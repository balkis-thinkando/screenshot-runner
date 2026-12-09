// Lesson:  AUC-1424 - Use page templates in your Confluence space
//          https://community.atlassian.com/learning/lesson/use-page-templates-in-your-confluence-space
// Image:   #1, section "Create a new page to use page templates" (a new draft with the Templates panel open and
//          "budget" typed in its search: one result, Budget Proposal Template; the panel and the All templates
//          button outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/ymx526pq66s34sh8ov3bg0faa0n232qp.png
// Recipe:  public.screenshot_recipes where asset_id = 'ymx526pq66s34sh8ov3bg0faa0n232qp'
// Opens the never-published draft "Team kickoff (test)" in SyncUp (batch 5 test data, 8 Dec 2026), clicks the
// Templates button under its empty body and types "budget" into the panel's search box (not into the page). No
// template is picked and nothing is published.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { hideTooltips } from "../lib/b2-editor";
import { hideSideButtons } from "../lib/b4-cspace";
import { confPeopleTweaks, openDraftEditor, openTemplatesPanel, templatesButton, templatesPanel, templatesSearch } from "../lib/b5-conf";

const panel = templatesPanel;
const result = (page: Page) => panel(page).getByRole("button", { name: /^Budget Proposal Template/ }).first();

runRecipe({
  file: "AUC-1424-1",
  assetId: "ymx526pq66s34sh8ov3bg0faa0n232qp",
  title: "AUC-1424 #1 - Templates panel search on a new page",
  product: "confluence",

  async navigate(page, s) {
    await openDraftEditor(page, s);
    await openTemplatesPanel(page);
    // Typed into the panel's search box only (the locator focuses it)
    await templatesSearch(page).pressSequentially("budget", { delay: 80 });
    await result(page).waitFor({ timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await hideTooltips(page);
    await hideSideButtons(page);
    await dimAreas(page, [panel(page), templatesButton(page)]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("Search box holds budget, with a clear button", async () => {
      const v = await templatesSearch(page).inputValue().catch(() => "");
      const clear = await panel(page).getByRole("button", { name: /Clear search/ }).isVisible().catch(() => false);
      return { pass: v === "budget" && clear, detail: `Search: "${v}"; clear button: ${clear}` };
    });

    await c.check("Result: Budget Proposal Template with its description", async () => {
      const t = (await result(page).innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      return { pass: /Describe your project scope/.test(t), detail: t ? t.slice(0, 100) : "Budget Proposal Template not listed" };
    });

    await c.check("Only one template matches (lesson: Displaying 1 of N templates)", async () => {
      const t = /Displaying[^.]*templates\./.exec((await panel(page).innerText()).replace(/\s+/g, " "))?.[0] ?? "";
      const n = Number(/Displaying (\d+)/.exec(t)?.[1] ?? NaN);
      return { pass: n === 1, detail: t || "No count line" };
    });

    await c.check("Filters for the matches (My Templates, Featured, categories)", async () => {
      const t = (await panel(page).innerText()).replace(/\s+/g, " ");
      const ok = /My Templates/.test(t) && /Featured/.test(t) && /Documentation/.test(t);
      return { pass: ok, detail: `My Templates: ${/My Templates/.test(t)}; Featured: ${/Featured/.test(t)}; Documentation: ${/Documentation/.test(t)}` };
    });

    await c.check("Panel tabs Templates and Import", async () => {
      const t = (await panel(page).getByRole("tab").allInnerTexts()).map((x) => x.trim()).filter(Boolean);
      return { pass: t.includes("Templates") && t.includes("Import"), detail: `Tabs: ${t.join(", ") || "none"}` };
    });

    await c.check("All templates button under the page", async () => {
      const t = (await templatesButton(page).innerText().catch(() => "")).trim();
      return { pass: t === "All templates", detail: t ? `Button: ${t}` : "No templates button" };
    });
    await c.check("No Rovo card in the panel (not in the lesson)", async () => {
      const v = await panel(page).getByRole("button", { name: "Create with Rovo" }).isVisible().catch(() => false);
      return { pass: !v, detail: v ? "Panel shows a \"Can't find what you're looking for?\" card with Create with Rovo" : "No Rovo card" };
    });
  },
});
