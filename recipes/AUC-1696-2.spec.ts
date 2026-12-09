// Lesson:  AUC-1696 - Use card colors on a Jira board
//          https://community.atlassian.com/learning/lesson/use-jira-card-colors
// Image:   #2, section "Configure card colors" (Board settings > Card colors: Select method "Priorities" and the
//          Color / Priority table; the nav item and the method are outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/f112h3574neo74104mddonobvwm1o252.png
// Recipe:  public.screenshot_recipes where asset_id = 'f112h3574neo74104mddonobvwm1o252'
// Opens the Card colors settings of board 324 "Nebula Software Squad" (M0029 - Launch Squad Space, company-managed;
// test data: card colors set to Priority on 8 Dec 2026; stand-in for "AP board"). Nothing is changed (no color,
// method or Remove is clicked).

import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { lines } from "../lib/b4-jspaces";
import { boardTweaks } from "../lib/b3-jboards";
import { boardSettingsChecks, contentArea, methodValue, openBoardSettings, settingsNavItem } from "../lib/b5-jplans";

const PRIORITIES = ["Critical", "Highest", "High", "Medium", "Low", "Lowest"];

runRecipe({
  file: "AUC-1696-2",
  assetId: "f112h3574neo74104mddonobvwm1o252",
  title: "AUC-1696 #2 - Board settings Card colors by priority",
  product: "jira",

  async navigate(page, s) {
    await openBoardSettings(page, s, "cardColors", "Card colors");
    await contentArea(page).getByText("Lowest", { exact: true }).first().waitFor({ timeout: 15_000 });
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    // The "Select method" field: its label and the select below it
    const field = contentArea(page).getByText("Select method", { exact: true }).first().locator("xpath=ancestor::*[.//*[@role='combobox' or contains(@class,'control')]][1]");
    await spotlightAreas(page, [settingsNavItem(page, "Card colors").locator("xpath=ancestor::a[1]"), field]);
  },

  async checks(page, c) {
    await boardSettingsChecks(page, c, "Card colors");
    await c.check("Card colors heading and 'Assign colors to cards to help your team identify work items easily.'", async () => {
      const t = await lines(contentArea(page));
      const h = t.includes("Card colors");
      const d = t.some((l) => l.startsWith("Assign colors to cards to help your team identify work items easily."));
      return { pass: h && d, detail: `Heading: ${h}; description: ${d}` };
    });
    await c.check("Select method: Priorities", async () => {
      const v = await methodValue(page);
      return { pass: v === "Priorities", detail: v === "Priority" ? 'UI change: the option is now "Priority"' : `Select method: "${v}"` };
    });
    await c.check(`Table Color / Priority with ${PRIORITIES.join(", ")}`, async () => {
      const t = await lines(contentArea(page));
      const missing = ["Color", "Priority", ...PRIORITIES].filter((p) => !t.includes(p));
      const extra = t.includes("Informational") ? "; extra priority 'Informational' (site setting)" : "";
      const remove = t.filter((l) => l === "Remove").length;
      return { pass: !missing.length, detail: `${missing.length ? `Missing: ${missing.join(", ")}` : "All present"}${extra}${remove ? `; ${remove} Remove links (not in the lesson)` : ""}` };
    });
  },
});
