// Edge Function: create-shot-ticket
// Creates SHOT work items for lesson screenshots that need replacing: one Epic per lesson (label
// lesson-<AlCat key>) and one Task per screenshot as a child of that Epic (labels asset-<asset_id>, verdict,
// Learning Content set to the lesson's AlCat object), with the new capture attached. The lesson's Epic is reused
// only while it is in Backlog; once it has moved on (In Progress, Done...), a new Epic is created for new Tasks, so
// the board has one Backlog Epic per lesson at a time. (The Epic create screen has no Learning Content field.)
// A screenshot that already has an open work item (label asset-<asset_id>) is skipped. Reviewers send a Task back
// with the Regenerate status. Captures are passed in the request and sent straight to Jira; they are
// never stored in Supabase.
//
// POST multipart/form-data, per lesson (scripts/lesson-tickets.mjs):
//   items           required  JSON array, every screenshot of ONE lesson:
//                             [{ asset_id, verdict, changes: string[], steps_changed?, ai_reviewed?, ai_repaired? }]
//                             verdict: material | steps_broken | manual_capture (the runner could not capture the
//                             screen: no screenshot needed; changes = why, then how to capture it, one line each)
//   screenshot:<asset_id>     PNG (the new capture), required except for manual_capture
//   comparison:<asset_id>     optional PNG: side-by-side of the current lesson image and the new capture
//   dry_run         optional  "true": validate everything and return the payload, change nothing
//
// Single screenshot (scripts/create-shot-ticket.mjs, by hand): asset_id, verdict, changes (plain text, one per
// line), screenshot, comparison, ai_reviewed, ai_repaired, steps_changed. Without issue_key it is handled as a
// lesson with one item (same rules as above). With issue_key:
//   issue_key       rewrite the description of this existing screenshot work item
//   attach_only     "true" with issue_key: only add the image(s) to that work item
//
// Auth: service role key as Bearer, or a one-time token from public.mint_shot_ticket_token()
// in the x-shot-token header (any valid project key as Bearer).
// Secrets: ATLASSIAN_API_TOKEN, ATLASSIAN_EMAIL (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are built in).

import { createClient } from "npm:@supabase/supabase-js@2";

const JIRA = "https://atlassiantraining.atlassian.net";
const PROJECT = "SHOT";
const ISSUE_TYPE = "Task";
const LEARNING_CONTENT = "customfield_13178";
const WORKSPACE_ID = "5f82c31c-7c7d-440b-887a-530eb23c1930";
const ASSETS = `https://api.atlassian.com/jsm/assets/workspace/${WORKSPACE_ID}/v1`;
const VERDICTS = ["material", "steps_broken", "manual_capture"];

type Item = {
  asset_id: string;
  verdict: string;
  changes: string[];
  steps_changed?: string;
  ai_reviewed?: boolean;
  ai_repaired?: boolean;
  png?: Uint8Array | null;
  comparison?: Uint8Array | null;
};

const jwtRole = (t: string) => {
  try {
    return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role ?? null;
  } catch {
    return null;
  }
};

// Atlassian Document Format helpers
const text = (t: string, marks?: unknown[]) => ({ type: "text", text: t, ...(marks ? { marks } : {}) });
const bold = (t: string) => text(t, [{ type: "strong" }]);
const heading = (t: string) => ({ type: "heading", attrs: { level: 3 }, content: [text(t)] });
const link = (t: string, href: string) => text(t, [{ type: "link", attrs: { href } }]);
const para = (...content: unknown[]) => ({ type: "paragraph", content });
const bullets = (items: unknown[][]) => ({
  type: "bulletList",
  content: items.map((c) => ({ type: "listItem", content: [para(...c)] })),
});

const isPng = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50;
const pngOf = async (f: FormDataEntryValue | null) => (f instanceof File ? new Uint8Array(await f.arrayBuffer()) : null);

Deno.serve(async (req) => {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Only the service role or a fresh one-time token may call this
    const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    if (bearer !== Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") && jwtRole(bearer) !== "service_role") {
      const { data } = await db
        .from("shot_ticket_tokens")
        .update({ used_at: new Date().toISOString() })
        .eq("token", req.headers.get("x-shot-token") ?? "")
        .is("used_at", null)
        .gt("created_at", new Date(Date.now() - 15 * 60_000).toISOString())
        .select("token");
      if (!data?.length) return Response.json({ error: "Not authorized" }, { status: 401 });
    }

    const apiToken = Deno.env.get("ATLASSIAN_API_TOKEN");
    const email = Deno.env.get("ATLASSIAN_EMAIL");
    if (!apiToken || !email) throw new Error("Missing ATLASSIAN_API_TOKEN or ATLASSIAN_EMAIL");
    const auth = "Basic " + btoa(`${email}:${apiToken}`);
    const jira = async (path: string, init: RequestInit = {}) => {
      const res = await fetch(`${JIRA}${path}`, {
        ...init,
        headers: { Authorization: auth, Accept: "application/json", ...(init.headers ?? {}) },
      });
      const body = await res.text();
      if (!res.ok) throw new Error(`Jira ${init.method ?? "GET"} ${path.split("?")[0]} ${res.status}: ${body.slice(0, 400)}`);
      return body ? JSON.parse(body) : null;
    };

    // Input
    const form = await req.formData();
    const dryRun = form.get("dry_run") === "true";
    const issueKey = String(form.get("issue_key") ?? "").trim();
    const attachOnly = form.get("attach_only") === "true";
    let items: Item[];
    if (form.has("items")) {
      try {
        items = JSON.parse(String(form.get("items")));
      } catch {
        return Response.json({ error: "items must be a JSON array" }, { status: 400 });
      }
      if (!Array.isArray(items) || !items.length) return Response.json({ error: "items must be a non-empty array" }, { status: 400 });
      for (const it of items) {
        it.png = await pngOf(form.get(`screenshot:${it.asset_id}`));
        it.comparison = await pngOf(form.get(`comparison:${it.asset_id}`));
      }
    } else {
      items = [{
        asset_id: String(form.get("asset_id") ?? ""),
        verdict: String(form.get("verdict") ?? ""),
        changes: String(form.get("changes") ?? "").split("\n"),
        steps_changed: String(form.get("steps_changed") ?? ""),
        ai_reviewed: form.get("ai_reviewed") === "true",
        ai_repaired: form.get("ai_repaired") === "true",
        png: await pngOf(form.get("screenshot")),
        comparison: await pngOf(form.get("comparison")),
      }];
    }
    for (const it of items) {
      it.asset_id = String(it.asset_id ?? "").trim();
      it.changes = (it.changes ?? []).map((s) => String(s).trim()).filter(Boolean);
      it.steps_changed = String(it.steps_changed ?? "").replace(/\s+/g, " ").trim().slice(0, 500);
      if (!it.asset_id) return Response.json({ error: "asset_id is required" }, { status: 400 });
      if (!attachOnly && !VERDICTS.includes(it.verdict)) return Response.json({ error: `verdict must be ${VERDICTS.join(" or ")} (${it.asset_id})` }, { status: 400 });
      if (!attachOnly && !it.changes.length) return Response.json({ error: `changes is required (${it.asset_id})` }, { status: 400 });
      if (it.png && !isPng(it.png)) return Response.json({ error: `screenshot must be a PNG (${it.asset_id})` }, { status: 400 });
      if (it.comparison && !isPng(it.comparison)) return Response.json({ error: `comparison must be a PNG (${it.asset_id})` }, { status: 400 });
      if (!it.png && (attachOnly || (!issueKey && it.verdict !== "manual_capture"))) {
        return Response.json({ error: `screenshot file is required (${it.asset_id})` }, { status: 400 });
      }
    }
    if (new Set(items.map((i) => i.asset_id)).size !== items.length) return Response.json({ error: "Each asset_id may appear once" }, { status: 400 });

    // Lesson context from Supabase: every item must belong to the same lesson
    const { data: recipes, error: rErr } = await db
      .from("screenshot_recipes")
      .select("asset_id, lesson_id, image_url")
      .in("asset_id", items.map((i) => i.asset_id));
    if (rErr) throw rErr;
    const recipeOf = new Map((recipes ?? []).map((r) => [r.asset_id, r]));
    const missing = items.filter((i) => !recipeOf.has(i.asset_id)).map((i) => i.asset_id);
    if (missing.length) return Response.json({ error: `No screenshot_recipes row for asset ${missing.join(", ")}` }, { status: 404 });
    const lessonIds = new Set((recipes ?? []).map((r) => r.lesson_id));
    if (lessonIds.size !== 1) return Response.json({ error: "All items must belong to the same lesson" }, { status: 400 });
    const lessonId = [...lessonIds][0];
    const [{ data: alcat }, { data: lesson }, { data: shots }] = await Promise.all([
      db.from("alcat_lessons").select("alcat_object_id, alcat_key, web_url").eq("lesson_id", lessonId).single(),
      db.from("lessons").select("title").eq("id", lessonId).single(),
      db.from("lesson_screenshots").select("asset_id, position, section").eq("lesson_id", lessonId).in("asset_id", items.map((i) => i.asset_id)),
    ]);
    if (!alcat) return Response.json({ error: `Lesson ${lessonId} is not in alcat_lessons` }, { status: 404 });
    const shotOf = new Map((shots ?? []).map((s) => [s.asset_id, s]));
    const imageNo = (a: string) => shotOf.get(a)?.position ?? null;
    const imageName = (a: string) => (imageNo(a) != null ? `image-${imageNo(a)}` : `image-${a}`);
    const assetLabel = (a: string) => `asset-${a}`;
    const lessonLabel = `lesson-${alcat.alcat_key}`;

    // Attach an item's capture (and side-by-side) to a ticket
    const attach = async (key: string, it: Item) => {
      if (!it.png) return;
      const upload = new FormData();
      upload.append("file", new Blob([it.png], { type: "image/png" }), `${alcat.alcat_key}-${imageName(it.asset_id)}-new.png`);
      if (it.comparison) upload.append("file", new Blob([it.comparison], { type: "image/png" }), `${alcat.alcat_key}-${imageName(it.asset_id)}-comparison.png`);
      await jira(`/rest/api/3/issue/${key}/attachments`, { method: "POST", headers: { "X-Atlassian-Token": "no-check" }, body: upload });
    };

    // Description of one screenshot's work item (template agreed with the owner, 5 Nov 2026)
    const imageDescription = (it: Item) => {
      const recipe = recipeOf.get(it.asset_id)!;
      const s = shotOf.get(it.asset_id);
      const where = s ? [para(text(`Lesson image ${s.position}${s.section ? `, section "${s.section}"` : ""}.`))] : [];
      return it.verdict === "manual_capture"
        ? {
          type: "doc",
          version: 1,
          content: [
            para(text("The screenshot runner could not capture this lesson screenshot automatically. Please capture it by hand and replace it in Contentful if the UI has changed.")),
            para(text("Lesson URL: "), link(alcat.web_url, alcat.web_url)),
            ...where,
            para(text("Current lesson image: "), link(recipe.image_url, recipe.image_url)),
            heading("Why it was not captured"),
            bullets(it.changes.slice(0, 1).map((c) => [text(c.replace(/^Why it could not be captured automatically:\s*/i, ""))])),
            ...(it.changes.length > 1 ? [heading("How to capture it"), bullets(it.changes.slice(1).map((c) => [text(c)]))] : []),
          ],
        }
        : {
          type: "doc",
          version: 1,
          content: [
            para(text("The product UI has changed, so this lesson screenshot needs replacing in Contentful. The new capture is attached.")),
            para(text("Lesson URL: "), link(alcat.web_url, alcat.web_url)),
            ...where,
            ...(it.steps_changed ? [para(text(`The steps to reach this screen have changed: ${it.steps_changed}`))] : []),
            heading("What changed"),
            bullets(it.changes.map((c) => [text(c)])),
          ],
        };
    };

    // ---- Existing work item by key (by hand): rewrite a screenshot work item's description, or only add images ----
    if (issueKey) {
      const it = items[0];
      if (items.length !== 1) return Response.json({ error: "issue_key takes a single screenshot" }, { status: 400 });
      const issue = await jira(`/rest/api/3/issue/${encodeURIComponent(issueKey)}?fields=labels`);
      const labels: string[] = issue.fields.labels ?? [];
      if (!labels.includes(assetLabel(it.asset_id))) {
        return Response.json({ error: `${issueKey} is not the ticket for asset ${it.asset_id}` }, { status: 409 });
      }
      if (attachOnly) {
        const files = it.comparison ? 2 : 1;
        if (dryRun) return Response.json({ status: "dry_run", key: issueKey, files });
        await attach(issueKey, it);
        return Response.json({ status: "attached", key: issueKey, url: `${JIRA}/browse/${issueKey}`, files });
      }
      if (labels.filter((l) => l.startsWith("asset-")).length > 1) {
        return Response.json({ error: `${issueKey} holds several screenshots: rewriting its description would remove the others. Edit it in Jira, or use attach_only.` }, { status: 409 });
      }
      const description = imageDescription(it);
      if (dryRun) return Response.json({ status: "dry_run", key: issueKey, description });
      await jira(`/rest/api/3/issue/${encodeURIComponent(issueKey)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: { description } }),
      });
      return Response.json({ status: "updated", key: issueKey, url: `${JIRA}/browse/${issueKey}` });
    }

    // ---- One Epic per lesson, one Task (child of the Epic) per screenshot (owner decisions 4 and 9 Dec 2026) ----

    // A screenshot that already has an open Task (any open non-Epic work item with its asset label) is skipped
    const assetQuoted = items.map((i) => `"${assetLabel(i.asset_id)}"`).join(", ");
    const [openTasks, openEpics] = await Promise.all([
      jira("/rest/api/3/search/jql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jql: `project = ${PROJECT} AND labels in (${assetQuoted}) AND issuetype != Epic AND statusCategory != Done ORDER BY created ASC`,
          fields: ["labels"],
          maxResults: 100,
        }),
      }),
      jira("/rest/api/3/search/jql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jql: `project = ${PROJECT} AND issuetype = Epic AND labels = "${lessonLabel}" AND status = Backlog ORDER BY created ASC`,
          fields: ["labels", "summary"],
          maxResults: 5,
        }),
      }),
    ]);
    const tasksOpen: { key: string; fields: { labels?: string[] } }[] = openTasks?.issues ?? [];
    const epic: { key: string } | null = openEpics?.issues?.[0] ?? null;
    const skipped: { asset_id: string; key: string }[] = [];
    const todo: Item[] = [];
    for (const it of items) {
      const holder = tasksOpen.find((i) => i.fields.labels?.includes(assetLabel(it.asset_id)));
      if (holder) skipped.push({ asset_id: it.asset_id, key: holder.key });
      else todo.push(it);
    }
    if (!todo.length) {
      const key = epic?.key ?? skipped[0].key;
      return Response.json({ status: "duplicate", key, url: `${JIRA}/browse/${key}`, tasks: [], skipped });
    }
    todo.sort((a, b) => (imageNo(a.asset_id) ?? 999) - (imageNo(b.asset_id) ?? 999));

    // The lesson's AlCat object (Learning Content field) must exist in Assets
    const learningContent = [{ workspaceId: WORKSPACE_ID, id: `${WORKSPACE_ID}:${alcat.alcat_object_id}`, objectId: String(alcat.alcat_object_id) }];
    const lessonTitle = lesson?.title ?? "lesson";
    const epicFields = {
      project: { key: PROJECT },
      issuetype: { name: "Epic" },
      summary: `${alcat.alcat_key}: ${lessonTitle}`.slice(0, 250),
      labels: ["screenshot-runner", lessonLabel],
      description: {
        type: "doc",
        version: 1,
        content: [
          para(text("Screenshots in this lesson that need replacing in Contentful. Each child work item is one lesson image, with the new capture attached. To ask for a new capture, move the child work item to Regenerate and say what is wrong in the comment.")),
          para(text("Lesson URL: "), link(alcat.web_url, alcat.web_url)),
        ],
      },
    };
    const taskFields = (it: Item, parent: string | null) => {
      const s = shotOf.get(it.asset_id);
      const manual = it.verdict === "manual_capture";
      return {
        project: { key: PROJECT },
        issuetype: { name: ISSUE_TYPE },
        ...(parent ? { parent: { key: parent } } : {}),
        summary: `${alcat.alcat_key} image ${s?.position ?? "?"}: ${manual ? "capture by hand" : "update screenshot"} (${lessonTitle})`.slice(0, 250),
        labels: [...new Set([
          "screenshot-runner",
          lessonLabel,
          assetLabel(it.asset_id),
          it.verdict.replace("_", "-"),
          ...(it.ai_reviewed ? ["ai-reviewed"] : []),
          ...(it.ai_repaired ? ["ai-repaired"] : []),
        ])],
        [LEARNING_CONTENT]: learningContent,
        description: imageDescription(it),
      };
    };

    if (dryRun) {
      const assetRes = await fetch(`${ASSETS}/object/${alcat.alcat_object_id}`, { headers: { Authorization: auth, Accept: "application/json" } });
      const assetObj = assetRes.ok ? await assetRes.json() : null;
      const perms = await jira(`/rest/api/3/mypermissions?projectKey=${PROJECT}&permissions=CREATE_ISSUES,CREATE_ATTACHMENTS,EDIT_ISSUES`);
      // Fields each work type accepts on create, so a dry run catches a screen that lacks parent or Learning Content
      const metaOf = async (type: string) => {
        const types = await jira(`/rest/api/3/issue/createmeta/${PROJECT}/issuetypes`);
        const id = (types.issueTypes ?? types.values ?? []).find((t: { name: string }) => t.name === type)?.id;
        if (!id) return { error: `no work type ${type}` };
        const meta = await jira(`/rest/api/3/issue/createmeta/${PROJECT}/issuetypes/${id}?maxResults=200`);
        const have = new Set((meta.fields ?? meta.values ?? []).map((f: { fieldId: string }) => f.fieldId));
        const want = type === "Epic" ? ["summary", "labels", "description"] : ["summary", "labels", "description", LEARNING_CONTENT, "parent"];
        return Object.fromEntries(want.map((f) => [f, have.has(f)]));
      };
      return Response.json({
        status: "dry_run",
        mode: epic ? "add_to_backlog_epic" : "new_epic",
        key: epic?.key ?? null,
        learning_content: assetObj ? { objectId: alcat.alcat_object_id, label: assetObj.label, objectKey: assetObj.objectKey } : { error: `Assets object ${alcat.alcat_object_id} ${assetRes.status}` },
        permissions: Object.fromEntries(Object.entries(perms.permissions).map(([k, v]) => [k, (v as { havePermission: boolean }).havePermission])),
        create_fields: { Epic: await metaOf("Epic"), [ISSUE_TYPE]: await metaOf(ISSUE_TYPE) },
        screenshots: todo.map((i) => ({ asset_id: i.asset_id, bytes: i.png?.length ?? 0, comparison: !!i.comparison })),
        skipped,
        fields: { epic: epic ? null : epicFields, tasks: todo.map((it) => taskFields(it, epic?.key ?? "<new epic>")) },
      });
    }

    let epicKey = epic?.key ?? null;
    if (!epicKey) {
      const assetRes = await fetch(`${ASSETS}/object/${alcat.alcat_object_id}`, { headers: { Authorization: auth, Accept: "application/json" } });
      if (!assetRes.ok) throw new Error(`Assets object ${alcat.alcat_object_id} ${assetRes.status}: ${(await assetRes.text()).slice(0, 200)}`);
      const created = await jira("/rest/api/3/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: epicFields }),
      });
      epicKey = created.key as string;
    }

    const tasks: { asset_id: string; key: string }[] = [];
    const errors: string[] = [];
    for (const it of todo) {
      const created = await jira("/rest/api/3/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: taskFields(it, epicKey) }),
      });
      tasks.push({ asset_id: it.asset_id, key: created.key });
      try {
        await attach(created.key, it);
      } catch (e) {
        errors.push(`${created.key}: ${String(e)}`);
      }
    }
    return Response.json({
      status: epic ? "updated" : "created",
      key: epicKey,
      url: `${JIRA}/browse/${epicKey}`,
      epic_created: !epic,
      tasks,
      added: tasks.map((t) => t.asset_id),
      skipped,
      attached: !errors.length,
      attach_error: errors.join("; ") || null,
    });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
});
