// SHOT work items, one per lesson (runs after the AI review, AI repair and manual-capture steps in CI).
// Those steps queue each screenshot that needs replacing (or capturing by hand) in results/tickets.jsonl.
// This step groups the queue by lesson and sends each lesson in one request to the create-shot-ticket Edge
// Function, which creates one ticket for the lesson with a section per screenshot, or adds the screenshots
// to the lesson's ticket when one is still open. A screenshot that already has an open ticket is skipped.
//
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, AI_REVIEW_DRY_RUN=true (the Edge Function validates and
//      returns what it would do; nothing is created), TICKETS_FILE (default results/tickets.jsonl).

import { existsSync, readFileSync } from "node:fs";
import { cell, db, summary } from "./ai-review.mjs";
import { sendLessonToShot, TICKETS_FILE } from "./shot.mjs";

const dryRun = process.env.AI_REVIEW_DRY_RUN === "true";

async function main() {
  const queued = existsSync(TICKETS_FILE) ? readFileSync(TICKETS_FILE, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  if (!queued.length) {
    console.log("No screenshots queued for SHOT tickets.");
    return;
  }
  // One entry per screenshot (a later step's result replaces an earlier one)
  const byAsset = new Map(queued.map((t) => [t.assetId, t]));

  const { data: recipes, error } = await db().from("screenshot_recipes").select("asset_id, lesson_id").in("asset_id", [...byAsset.keys()]);
  if (error) throw new Error(`Could not read screenshot_recipes: ${error.message}`);
  const lessonOf = new Map((recipes ?? []).map((r) => [r.asset_id, r.lesson_id]));

  const groups = new Map();
  const lines = ["\n## SHOT tickets (one per lesson)", "", "| Lesson | Ticket | Screenshots | Note |", "|---|---|---|---|"];
  let failures = 0;
  for (const t of byAsset.values()) {
    const lesson = lessonOf.get(t.assetId);
    if (!lesson) {
      failures++;
      lines.push(`| ? | not created | ${cell(t.title)} | No screenshot_recipes row for asset ${cell(t.assetId)} |`);
      continue;
    }
    if (!groups.has(lesson)) groups.set(lesson, []);
    groups.get(lesson).push(t);
  }

  for (const items of groups.values()) {
    const name = items[0].title?.match(/^AUC-\d+/)?.[0] ?? "lesson";
    const shots = items.map((t) => t.title?.match(/#\d+/)?.[0] ?? t.assetId).join(", ");
    let ticket = "";
    let note = "";
    try {
      const { ok, body } = await sendLessonToShot(items, { dryRun });
      if (!ok) throw new Error(body.error ?? JSON.stringify(body));
      const skipped = (body.skipped ?? []).map((s) => `${s.asset_id} already open in ${s.key}`);
      if (body.status === "dry_run") {
        ticket = body.key ? `${body.key} (dry run: would add)` : "(dry run: would create)";
        note = [body.fields?.summary, ...skipped].filter(Boolean).join("; ");
      } else {
        ticket = `${body.key} (${body.status === "duplicate" ? "already open" : body.status})`;
        note = [...skipped, ...(body.attach_error ? [`Images not attached: ${body.attach_error}`] : [])].join("; ");
        if (body.attach_error) failures++;
      }
    } catch (e) {
      failures++;
      ticket = "failed";
      note = e.message;
    }
    console.log(`${name} [${shots}]: ${ticket} ${note}`);
    lines.push(`| ${cell(name)} | ${cell(ticket)} | ${cell(shots)} | ${cell(note)} |`);
  }

  summary(lines.join("\n") + "\n" + (dryRun ? "\n_Dry run: no tickets were created or changed._\n" : ""));
  if (failures) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  summary(`\n_SHOT tickets failed: ${cell(e.message)}_\n`);
  process.exit(1);
});
