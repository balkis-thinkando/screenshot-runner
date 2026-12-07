// Lesson:  AUC-728 - Configure Jira dashboard gadgets (Dashboard data sources)
//          https://community.atlassian.com/learning/lesson/configure-jira-dashboard-gadgets
// Image:   #2 (All work in the JQL view with the Save filter dialog open and a filter name typed; an arrow points
//          from Save filter to the dialog)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/o3n5xjeu8g7f4fkk73w3qn1ino5y342h.png
// Recipe:  public.screenshot_recipes where asset_id = 'o3n5xjeu8g7f4fkk73w3qn1ino5y342h'
// Runs a JQL search for unestimated work items of Mobile Dev (MOBL; the lesson's "Acme Dev" space is not on the test
// site), clicks Save filter and types the lesson's filter name. Read only: Add and Save are never clicked, so no
// filter is created. The result rows change over time, so the table is masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { openSignedIn } from "../lib/jira";
import { dialogWith, safeText, slow } from "../lib/b4-jadmin";

const JQL = 'project = MOBL AND "Story point estimate" is EMPTY ORDER BY created DESC';
const NAME = "Unplanned MOBL work items";
const dialog = (page: Page) => dialogWith(page, "Save filter");

runRecipe({
  file: "AUC-728-2",
  assetId: "o3n5xjeu8g7f4fkk73w3qn1ino5y342h",
  title: "AUC-728 #2 - Save filter dialog",
  product: "jira",

  async navigate(page, s) {
    slow();
    // All work with the query; the JQL view opens on its own for a JQL query (the test site can take minutes)
    await openSignedIn(page, s, `/issues/?jql=${encodeURIComponent(JQL)}`);
    const error = page.getByText(/JQL error|does not exist/);
    await page.getByText(/^\d+ of \d+\+?$/).or(page.locator("table tbody tr")).or(error).first().waitFor({ timeout: 240_000 });
    if (await error.first().isVisible().catch(() => false)) throw new Error(`Search failed: ${(await error.first().innerText()).slice(0, 200)}`);
    const jqlToggle = page.locator('[data-testid="issue-navigator.ui.refinement-bar.search-mode-switcher.toggle-button.advanced"]');
    const editor = page.locator('[data-testid="jql-editor-input"]');
    for (let i = 0; i < 3 && !(await editor.isVisible().catch(() => false)); i++) {
      await jqlToggle.click().catch(() => {});
      await editor.waitFor({ timeout: 15_000 }).catch(() => {});
    }
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(1_500);
    await page.getByRole("button", { name: "Save filter" }).first().click();
    await dialog(page).waitFor({ timeout: 20_000 });
    await dialog(page).getByRole("textbox").first().fill(NAME);
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jiraPeopleTweaks(page, s);
    await spotlight(page, dialog(page), { markers: false });
  },

  mask: (page) => [page.locator("table tbody"), page.getByText(/^\d+ of \d+\+?$/)],

  async checks(page, c) {
    await c.check("Dialog 'Save filter' with the required-fields note", async () => {
      const t = await safeText(dialog(page));
      const ok = t.includes("Save filter") && /Required fields are marked with an asterisk/.test(t);
      return { pass: ok, detail: ok ? "Present" : `Dialog text: ${t.replace(/\s+/g, " ").slice(0, 80)}` };
    });

    await c.check("Name (required) holds the typed name; Description field", async () => {
      const t = await safeText(dialog(page));
      const value = await dialog(page).getByRole("textbox").first().inputValue().catch(() => "");
      const ok = /Name\s*\*/.test(t) && t.includes("Description") && value === NAME;
      return { pass: ok, detail: `Name label: ${/Name\s*\*/.test(t)}; Description: ${t.includes("Description")}; typed name kept: ${value === NAME}` };
    });

    await c.check("Viewers: Private (Only you) with Add; My organization listed", async () => {
      const t = (await safeText(dialog(page))).replace(/\s+/g, " ");
      const parts = { viewers: /Viewers/.test(t), private: /Private/.test(t), onlyYou: /Only you/.test(t), org: /My organization/.test(t) };
      const add = await dialog(page).getByRole("button", { name: /^Add/ }).count();
      const ok = Object.values(parts).every(Boolean) && add >= 1;
      return { pass: ok, detail: `${Object.entries(parts).map(([k, v]) => `${k}: ${v}`).join("; ")}; Add buttons: ${add}${parts.org ? "" : " (the test site lists 'Private' under Viewers, not 'My organization': default sharing setting)"}` };
    });

    await c.check("Editors: Private (Only you) with Add", async () => {
      const t = (await safeText(dialog(page))).replace(/\s+/g, " ");
      const ok = /Editors.*Private/.test(t);
      return { pass: ok, detail: ok ? "Present" : `Editors section: ${/Editors/.test(t)}` };
    });

    await c.check("Cancel and Save buttons", async () => {
      const cancel = await dialog(page).getByRole("button", { name: "Cancel", exact: true }).isVisible().catch(() => false);
      const save = await dialog(page).getByRole("button", { name: "Save", exact: true }).isVisible().catch(() => false);
      return { pass: cancel && save, detail: `Cancel: ${cancel}; Save: ${save}` };
    });

    await c.check("Search page behind: JQL view with the query", async () => {
      const editor = await page.locator('[data-testid="jql-editor-input"]').innerText().catch(() => "");
      const ok = /project = MOBL/.test(editor) && /Story point/.test(editor);
      return { pass: ok, detail: ok ? "Query shown" : `Editor: ${editor.slice(0, 80) || "not visible"}` };
    });
  },
});
