// SHOT work items: one Epic per lesson, one Task per screenshot (runs after the AI review, AI repair and
// manual-capture steps in CI). Those steps queue each screenshot that needs replacing (or capturing by hand) in
// results/tickets.jsonl. This step groups the queue by lesson and sends each lesson in one request to the
// create-shot-ticket Edge Function, which creates the lesson's Epic (or reuses it while it is in Backlog) and a child Task per
// screenshot with the new capture attached. A screenshot that already has an open work item is skipped.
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
  const lines = ["\n## SHOT work items (Epic per lesson, Task per screenshot)", "", "| Lesson | Epic | Screenshots | Note |", "|---|---|---|---|"];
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
      const imageOf = new Map(items.map((t) => [t.assetId, t.title?.match(/#\d+/)?.[0] ?? t.assetId]));
      const skipped = (body.skipped ?? []).map((s) => `${imageOf.get(s.asset_id) ?? s.asset_id} already open in ${s.key}`);
      if (body.status === "dry_run") {
        const missing = Object.entries(body.create_fields ?? {}).flatMap(([type, f]) => Object.entries(f).filter(([, ok]) => ok !== true).map(([k]) => `${type} ${k}`));
        ticket = body.key ? `${body.key} (dry run: would add ${body.fields?.tasks?.length ?? 0} tasks)` : `(dry run: would create an Epic and ${body.fields?.tasks?.length ?? 0} tasks)`;
        note = [body.fields?.epic?.summary, ...skipped, ...(missing.length ? [`Create screen lacks: ${missing.join(", ")}`] : [])].filter(Boolean).join("; ");
      } else {
        const tasks = (body.tasks ?? []).map((t) => `${imageOf.get(t.asset_id) ?? t.asset_id} ${t.key}`);
        ticket = `${body.key} (${body.status === "duplicate" ? "already open" : body.epic_created ? "new Epic" : "existing Epic"})`;
        note = [...(tasks.length ? [`Tasks: ${tasks.join(", ")}`] : []), ...skipped, ...(body.attach_error ? [`Images not attached: ${body.attach_error}`] : [])].join("; ");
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
