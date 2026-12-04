// Lesson:  AUC-656 - Jira app integration (Discover apps and integrations)
//          https://community.atlassian.com/learning/lesson/jira-app-integration
// Image:   #1 (work item EO-2 "New-hire first engagement" with the + (Add or create) menu open on its Create new tab:
//          Page, Live doc, Whiteboard, Loom video; the + button and the menu are outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12HO.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12HO'
// Opens EO-2 (the lesson's work item; full page, the lesson shows it as a dialog over the board), clicks + and the
// menu's "Create new" tab. Since late 2026 the + menu is a searchable list (Create subtask, Link work item, Add
// attachment, Add web link, Video, Idea) with no tabs and no Page / Live doc / Whiteboard / Loom video; the checks say so. Read only: no menu item (Page, Live doc...) is clicked, nothing is uploaded or linked.
// People are shown with fake names.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { AUC383_SUMMARY, AUC383_WORK_ITEM, jiraPeopleTweaks, openWorkItem, quickAddButton } from "../lib/b2-jira";
import { markPopup, safeText, slow } from "../lib/b4-jadmin";

const menu = (page: Page) => page.locator('[data-screenshot-area="add-menu"]');
const TABS = ["Upload files", "Add link", "Create new"];
const ITEMS = ["Page", "Live doc", "Whiteboard", "Loom video"];
const tabLike = (page: Page, name: string) =>
  page.getByRole("tab", { name, exact: true }).or(page.getByRole("radio", { name, exact: true })).or(page.getByRole("button", { name, exact: true })).first();

runRecipe({
  file: "AUC-656-1",
  assetId: "AT12HO",
  title: "AUC-656 #1 - Add or create menu, Create new",
  product: "jira",

  async navigate(page, s) {
    slow();
    await openWorkItem(page, s, AUC383_WORK_ITEM, AUC383_SUMMARY);
    await quickAddButton(page).click();
    // The menu: since late 2026 a searchable list (Create subtask, Link work item, Add attachment...) instead of tabs
    const anyItem = page.getByText(/^(Upload files|Create subtask|Add attachment|Link work item)$/).first();
    await anyItem.waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_000);
    // Switch the menu to its Create new tab when it has one (only changes which options the menu lists)
    const create = tabLike(page, "Create new");
    if (await create.isVisible().catch(() => false)) {
      await create.click();
      await page.waitForTimeout(1_500);
    }
    await markPopup(page, anyItem, "add-menu", 150);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jiraPeopleTweaks(page, s);
    await spotlightAreas(page, [quickAddButton(page), menu(page)]);
  },

  async checks(page, c) {
    await c.check(`Menu tabs: ${TABS.join(", ")}`, async () => {
      const t = await safeText(menu(page));
      const missing = TABS.filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}; menu: ${t.replace(/\s+/g, " ").slice(0, 100)}` : "All present" };
    });

    await c.check(`Create new options: ${ITEMS.join(", ")}`, async () => {
      const t = (await safeText(menu(page))).split("\n").map((l) => l.trim());
      const missing = ITEMS.filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}; menu lists: ${t.filter(Boolean).join(", ").slice(0, 120)}` : "All present" };
    });

    await c.check(`Work item ${AUC383_WORK_ITEM} '${AUC383_SUMMARY}' with Description`, async () => {
      const h = await page.getByRole("heading", { name: AUC383_SUMMARY }).first().isVisible().catch(() => false);
      const d = await page.getByRole("heading", { name: "Description" }).or(page.getByText("Description", { exact: true })).first().isVisible().catch(() => false);
      return { pass: h && d, detail: `Title: ${h}; Description: ${d}` };
    });
  },
});
