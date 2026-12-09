// Sends captures to the create-shot-ticket Edge Function (creates the SHOT work item, sets Learning
// Content, attaches the images). In CI, ai-review.mjs, ai-repair.mjs and manual-tickets.mjs only queue
// their results (queueTicket); lesson-tickets.mjs then sends one request per lesson (sendLessonToShot).
// sendToShot (one screenshot) is used by create-shot-ticket.mjs, by hand.
// Auth: SUPABASE_SERVICE_ROLE_KEY, or SHOT_TOKEN (from select public.mint_shot_ticket_token()) with
// SUPABASE_ANON_KEY. SUPABASE_URL is required.

import { appendFileSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { sideBySide } from "./compare.mjs";
import { brand } from "./frame.mjs";

/**
 * @param {{ assetId: string, verdict: string, changes: string[] | string, png?: string, issue?: string,
 *           aiReviewed?: boolean, aiRepaired?: boolean, stepsChanged?: string, dryRun?: boolean, raw?: boolean,
 *           lessonImage?: string, attachOnly?: boolean }} t
 * The capture is framed like the lesson images before it is attached, unless raw is true. With lessonImage
 * (URL of the current lesson image), a side-by-side comparison is attached too. With issue and attachOnly,
 * the images are added to that ticket and its description is left alone. aiRepaired (label ai-repaired) and
 * stepsChanged (how the path to the screen changed) come from scripts/ai-repair.mjs.
 * @returns {Promise<{ ok: boolean, body: any }>}
 */
export async function sendToShot(t) {
  const { SUPABASE_URL } = process.env;
  if (!SUPABASE_URL) throw new Error("Set SUPABASE_URL");
  const headers = authHeaders();

  const form = new FormData();
  form.append("asset_id", t.assetId);
  form.append("verdict", t.verdict);
  form.append("changes", Array.isArray(t.changes) ? t.changes.join("\n") : t.changes);
  if (t.issue) form.append("issue_key", t.issue);
  if (t.attachOnly) form.append("attach_only", "true");
  if (t.aiReviewed) form.append("ai_reviewed", "true");
  if (t.aiRepaired) form.append("ai_repaired", "true");
  if (t.stepsChanged) form.append("steps_changed", t.stepsChanged);
  if (t.dryRun) form.append("dry_run", "true");

  // Framed copy and comparison in the temp folder, removed once sent
  const stem = join(tmpdir(), `shot-${process.pid}-${basename(t.png ?? "capture.png", ".png")}`);
  const framed = t.png && !t.raw ? `${stem}-framed.png` : null;
  const comparison = t.png && t.lessonImage ? `${stem}-comparison.png` : null;
  try {
    if (framed) await brand(t.png, framed);
    if (comparison) await sideBySide(t.lessonImage, framed ?? t.png, comparison);
    if (t.png) form.append("screenshot", new Blob([readFileSync(framed ?? t.png)], { type: "image/png" }), basename(t.png));
    if (comparison) form.append("comparison", new Blob([readFileSync(comparison)], { type: "image/png" }), "comparison.png");
    const res = await fetch(`${SUPABASE_URL}/functions/v1/create-shot-ticket`, { method: "POST", headers, body: form });
    return { ok: res.ok, body: await res.json() };
  } finally {
    for (const f of [framed, comparison]) if (f) rmSync(f, { force: true });
  }
}

export const TICKETS_FILE = process.env.TICKETS_FILE ?? "results/tickets.jsonl";

/**
 * Queues a screenshot for this run's SHOT work items (a Task under the lesson's Epic) (sent by scripts/lesson-tickets.mjs at the end of the run).
 * @param {{ assetId: string, title: string, verdict: string, changes: string[], png?: string, lessonImage?: string,
 *           aiReviewed?: boolean, aiRepaired?: boolean, stepsChanged?: string }} t
 */
export function queueTicket(t) {
  mkdirSync(dirname(TICKETS_FILE), { recursive: true });
  appendFileSync(TICKETS_FILE, JSON.stringify(t) + "\n");
}

const authHeaders = () => {
  const { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY, SHOT_TOKEN } = process.env;
  const headers = SUPABASE_SERVICE_ROLE_KEY
    ? { Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` }
    : SHOT_TOKEN && SUPABASE_ANON_KEY
      ? { Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "x-shot-token": SHOT_TOKEN }
      : null;
  if (!headers) throw new Error("Set SUPABASE_SERVICE_ROLE_KEY, or SHOT_TOKEN and SUPABASE_ANON_KEY");
  return headers;
};

/**
 * Sends every queued screenshot of ONE lesson in one request: one ticket per lesson, or new sections on the
 * lesson's open ticket. Each capture is framed like the lesson images; with lessonImage a side-by-side is
 * attached too.
 * @param {Array<{ assetId: string, verdict: string, changes: string[], png?: string, lessonImage?: string,
 *                 aiReviewed?: boolean, aiRepaired?: boolean, stepsChanged?: string }>} items
 * @param {{ dryRun?: boolean }} [opts]
 * @returns {Promise<{ ok: boolean, body: any }>}
 */
export async function sendLessonToShot(items, opts = {}) {
  if (!process.env.SUPABASE_URL) throw new Error("Set SUPABASE_URL");
  const headers = authHeaders();
  const form = new FormData();
  form.append(
    "items",
    JSON.stringify(items.map((t) => ({
      asset_id: t.assetId,
      verdict: t.verdict,
      changes: t.changes,
      steps_changed: t.stepsChanged ?? "",
      ai_reviewed: !!t.aiReviewed,
      ai_repaired: !!t.aiRepaired,
    }))),
  );
  if (opts.dryRun) form.append("dry_run", "true");
  const temp = [];
  try {
    for (const t of items) {
      if (!t.png) continue;
      const stem = join(tmpdir(), `shot-${process.pid}-${t.assetId}`);
      const framed = `${stem}-framed.png`;
      temp.push(framed);
      await brand(t.png, framed);
      form.append(`screenshot:${t.assetId}`, new Blob([readFileSync(framed)], { type: "image/png" }), `${t.assetId}.png`);
      if (t.lessonImage) {
        const comparison = `${stem}-comparison.png`;
        temp.push(comparison);
        await sideBySide(t.lessonImage, framed, comparison);
        form.append(`comparison:${t.assetId}`, new Blob([readFileSync(comparison)], { type: "image/png" }), "comparison.png");
      }
    }
    const res = await fetch(`${process.env.SUPABASE_URL}/functions/v1/create-shot-ticket`, { method: "POST", headers, body: form });
    return { ok: res.ok, body: await res.json() };
  } finally {
    for (const f of temp) rmSync(f, { force: true });
  }
}
