// Lesson:  AUC-1695 - Use swimlanes to group work on a company-managed Jira board
//          https://community.atlassian.com/learning/lesson/use-jira-board-swimlanes
// Image:   #2, section "Use swimlanes to group work for better visibility" (Board settings > Swimlanes: Select method
//          "Assignee", Unassigned work items "Show below other swimlanes"; the nav item and the settings are outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT11VU.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT11VU'
// Opens the Swimlanes settings of board 324 "Nebula Software Squad" (M0029 - Launch Squad Space, company-managed;
// test data: swimlanes set to Assignee on 8 Dec 2026; stand-in for "MP board"). The method menu is never opened and
// nothing is changed (a change saves at once).

import { runRecipe } from "../lib/recipe";
import { lines } from "../lib/b4-jspaces";
import { boardTweaks } from "../lib/b3-jboards";
import { around, box, boardSettingsChecks, contentArea, methodValue, openBoardSettings, settingsNavItem, spotlightRects, textBox } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-1695-2",
  assetId: "AT11VU",
  title: "AUC-1695 #2 - Board settings Swimlanes by Assignee",
  product: "jira",

  async navigate(page, s) {
    await openBoardSettings(page, s, "swimlanes", "Swimlanes");
    await page.getByText("Show above other swimlanes").first().waitFor({ timeout: 15_000 });
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    const main = contentArea(page);
    const nav = await box(settingsNavItem(page, "Swimlanes").locator("xpath=ancestor::a[1]"), "Swimlanes nav item");
    const settings = around([
      // The "Select method" field: its label and the select below it
      await box(main.getByText("Select method", { exact: true }).first().locator("xpath=ancestor::*[.//*[@role='combobox' or contains(@class,'control')]][1]"), "Select method field"),
      await textBox(main.getByText("Choose where unassigned work will be shown on your board.").first(), "Unassigned description"),
      await textBox(main.getByText("Show above other swimlanes").first(), "Show above option"),
    ]);
    await spotlightRects(page, [nav, settings]);
  },

  async checks(page, c) {
    await boardSettingsChecks(page, c, "Swimlanes");
    await c.check("Swimlanes heading and 'Add swimlanes to your board to group work items together.' with Read more link", async () => {
      const t = await lines(contentArea(page));
      const h = t.includes("Swimlanes");
      const d = t.some((l) => l.startsWith("Add swimlanes to your board to group work items together."));
      const more = t.some((l) => l.includes("Read more about swimlanes"));
      return { pass: h && d && more, detail: `Heading: ${h}; description: ${d}; Read more: ${more}` };
    });
    await c.check("Select method: Assignee", async () => {
      const v = await methodValue(page);
      return { pass: v === "Assignee", detail: `Select method: "${v}"` };
    });
    await c.check("Unassigned work items: 'Show below other swimlanes' selected, 'Show above other swimlanes'", async () => {
      const below = await page.getByRole("radio", { name: "Show below other swimlanes" }).isChecked().catch(() => false);
      const above = await page.getByRole("radio", { name: "Show above other swimlanes" }).isVisible().catch(() => false);
      const h = (await lines(contentArea(page))).includes("Unassigned work items");
      return { pass: below && above && h, detail: `Heading: ${h}; below selected: ${below}; above option: ${above}` };
    });
  },
});
