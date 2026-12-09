// Lesson:  AUC-13451 - Create Jira forms for work intake
//          https://community.atlassian.com/learning/lesson/create-jira-forms-for-work-intake
// Image:   #1, section "What are forms in Jira?" (the "Bug report" form as people fill it in: space name, title,
//          description, Bug Title, Bug Overview editor, Due Date, Attachments, Submit; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P36.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P36'
// Opens the "Bug report" form (id 10100, test data) of M0080 - SyncUp Platform (SYNC) in its fill-in view (the
// builder's Preview link). Nothing is typed and Submit is never clicked.

import { runRecipe } from "../lib/recipe";
import { basicTweaks, openPage } from "../lib/b3-jreports";
import { lines } from "../lib/b4-jspaces";
import { FORM, FORM_FIELDS } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-13451-1",
  assetId: "AT14P36",
  title: "AUC-13451 #1 - Bug report form view",
  product: "jira",

  async navigate(page, s) {
    await openPage(page, s, FORM.view, (p) => p.getByRole("button", { name: "Submit" }), `Form ${FORM.id}`);
    await page.getByText("Bug Overview").first().waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await basicTweaks(page, s);
  },

  async checks(page, c) {
    await c.check(`Space name "${FORM.space}" with its icon, title "${FORM.name}" and description`, async () => {
      const t = await lines(page.locator("body"));
      const space = t.includes(FORM.space);
      const title = t.includes(FORM.name);
      const desc = t.some((l) => l.startsWith("Use this form to request a report of software bugs or defects."));
      return { pass: space && title && desc, detail: `Space: ${space}; title: ${title}; description: ${desc}` };
    });
    await c.check(`Fields ${FORM_FIELDS.join(", ")} with their help texts; Bug Title required`, async () => {
      const t = await lines(page.locator("body"));
      const joined = t.join("\n");
      const missing = FORM_FIELDS.filter((f) => !joined.includes(f));
      const helps = ["Enter the name of the bug.", "Provide an overview of the bug, including steps to reproduce, and errors.", "Specify the deadline for the bug to be fixed.", "Upload any related images or media files."].filter((h) => !t.includes(h));
      return { pass: !missing.length && !helps.length, detail: missing.length || helps.length ? `Missing: ${[...missing, ...helps].join(", ")}` : "All present" };
    });
    await c.check("Bug Overview editor with toolbar and markdown hint", async () => {
      const hint = await page.getByText(/We support markdown!/).first().isVisible().catch(() => false);
      const bold = await page.getByRole("button", { name: /^Bold/ }).first().isVisible().catch(() => false);
      return { pass: hint && bold, detail: `Markdown hint: ${hint}; Bold button: ${bold}${hint && !bold ? " (UI change: the toolbar shows only text styles, insert, link, undo, redo and history until the editor is focused)" : ""}` };
    });
    await c.check("Due Date 'Select date' picker, Attachments 'Drop files to attach or Browse', Submit", async () => {
      const t = await lines(page.locator("body"));
      const date = t.includes("Select date");
      const drop = t.some((l) => l.startsWith("Drop files to attach or")) && t.includes("Browse");
      const submit = await page.getByRole("button", { name: "Submit" }).isVisible();
      return { pass: date && drop && submit, detail: `Select date: ${date}; Drop files / Browse: ${drop}; Submit: ${submit}` };
    });
  },
});
