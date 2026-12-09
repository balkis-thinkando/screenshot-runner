// Lesson:  AUC-403 - Create pages in Confluence
//          https://community.atlassian.com/learning/lesson/how-to-create-a-page-in-confluence
// Image:   #5, section "Use page templates" (a new draft in the editor with the Templates panel open on the right:
//          Templates and Import tabs, space picker, search, category filters, Sort by, template list; outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/tk571m13vi48trh78410016r41235254.png
// Recipe:  public.screenshot_recipes where asset_id = 'tk571m13vi48trh78410016r41235254'
// Opens the never-published draft "Team kickoff (test)" in SyncUp (batch 5 test data, 8 Dec 2026) and clicks the
// Templates button under its empty body, which opens the panel. No template is picked, nothing is typed into the
// page and nothing is published. The template count and list are masked (they follow the site's templates).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { hideTooltips } from "../lib/b2-editor";
import { hideSideButtons } from "../lib/b4-cspace";
import { confPeopleTweaks, openDraftEditor, openTemplatesPanel, templatesPanel, templatesSearch } from "../lib/b5-conf";

const panel = templatesPanel;
const tabs = async (page: Page) => (await panel(page).getByRole("tab").allInnerTexts()).map((t) => t.trim()).filter(Boolean);

runRecipe({
  file: "AUC-403-5",
  assetId: "tk571m13vi48trh78410016r41235254",
  title: "AUC-403 #5 - Templates panel on a new page",
  product: "confluence",

  async navigate(page, s) {
    await openDraftEditor(page, s);
    await openTemplatesPanel(page);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await hideTooltips(page);
    await hideSideButtons(page);
    await dimAreas(page, [panel(page)]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [panel(page).getByText(/templates\.$/), panel(page).locator('button:has-text("Star ")').locator("xpath=..")],

  async checks(page, c) {
    await c.check("Panel tabs Templates and Import", async () => {
      const t = await tabs(page);
      const ok = t.includes("Templates") && t.includes("Import");
      return { pass: ok, detail: `Tabs: ${t.join(", ") || "none"}` };
    });

    await c.check("Space picker: Select a template from this space", async () => {
      const v = await panel(page).getByText("Select a template from this space").first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });

    await c.check("Search box: Search author, category, topic", async () => {
      const v = await templatesSearch(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });

    await c.check("Category filters start with My Templates and Featured", async () => {
      const t = ((await panel(page).innerText()).split("Sort by")[0].split(/Create with Rovo/).pop() ?? "").replace(/\s+/g, " ").trim();
      const ok = /^My Templates\b/.test(t) && /Featured/.test(t);
      return { pass: ok, detail: `Filters: ${t.slice(0, 120) || "none"}` };
    });

    await c.check("Sort by and the template count", async () => {
      const sort = await panel(page).getByText("Sort by").first().isVisible().catch(() => false);
      const count = /Displaying[^.]*templates\./.exec((await panel(page).innerText()).replace(/\s+/g, " "))?.[0] ?? "";
      return { pass: sort && /Displaying/.test(count), detail: `Sort by: ${sort}; count: ${count || "none"}` };
    });

    await c.check("Template list with names and descriptions", async () => {
      const n = await panel(page).locator('button:has-text("Star ")').count();
      const items = await panel(page).getByRole("button").filter({ hasNotText: /^Star / }).evaluateAll((bs) => bs.filter((b) => (b as HTMLElement).innerText.split("\n").length >= 2).length);
      return { pass: items >= 3, detail: `${items} templates listed (${n} star buttons)` };
    });
    await c.check("No Rovo card in the panel (not in the lesson)", async () => {
      const v = await panel(page).getByRole("button", { name: "Create with Rovo" }).isVisible().catch(() => false);
      return { pass: !v, detail: v ? "Panel shows a \"Can't find what you're looking for?\" card with Create with Rovo" : "No Rovo card" };
    });
  },
});
