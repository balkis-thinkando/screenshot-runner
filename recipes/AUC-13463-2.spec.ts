// Lesson:  AUC-13463 - Jira project template types
//          https://community.atlassian.com/learning/lesson/jira-project-template-types
// Image:   #2 (Marketing Content board; the Spaces item of the sidebar, with its + and ... buttons, is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12KF.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12KF'
// Opens the Marketing Content (MC) board, the lesson's space, and outlines the Spaces sidebar item. In the lesson the
// Spaces section is collapsed; expanding or collapsing it is a saved preference, so the recipe does not click it. The
// recent spaces under it depend on the account's history and are masked. Cards are masked too.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { boardTweaks, columnNames, selectedTab } from "../lib/b3-jboards";
import { lines, main, openAndWait } from "../lib/b4-jspaces";

/** The Spaces row of the sidebar: the row holding the Create space and More actions for spaces buttons. */
const spacesRow = (page: Page) =>
  page.getByRole("button", { name: "Create space" }).first().locator("xpath=ancestor::*[.//*[normalize-space(text())='Spaces']][1]");
const cards = (page: Page) => page.locator('[data-testid*="card"][data-testid$="card"], [data-testid="platform-board-kit.ui.card.card"]');

runRecipe({
  file: "AUC-13463-2",
  assetId: "AT12KF",
  title: "AUC-13463 #2 - Spaces in the sidebar",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/jira/core/projects/MC/board", (p) => p.getByRole("button", { name: "Create space" }), "Marketing Content board");
    await main(page).getByText("Marketing Content", { exact: true }).first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await boardTweaks(page, s);
    await spotlight(page, spacesRow(page), { markers: false });
  },

  mask: (page) => [cards(page), page.getByText("Recent", { exact: true }).locator("xpath=..")],

  async checks(page, c) {
    await c.check("Sidebar 'Spaces' item with Create space (+) and More actions (...)", async () => {
      const t = (await spacesRow(page).innerText().catch(() => "")).trim();
      const plus = await page.getByRole("button", { name: "Create space" }).first().isVisible().catch(() => false);
      const more = await page.getByRole("button", { name: "More actions for spaces" }).first().isVisible().catch(() => false);
      return { pass: t.startsWith("Spaces") && plus && more, detail: `Row: "${t.split("\n")[0]}"; +: ${plus}; ...: ${more}` };
    });
    await c.check("Sidebar items: For you, Recent, Starred, Apps, Roadmaps, Plans, Spaces, Filters, Dashboards, Operations", async () => {
      const nav = await lines(page.locator('[data-testid="page-layout.sidebar"]'));
      const missing = ["For you", "Recent", "Starred", "Apps", "Roadmaps", "Plans", "Spaces", "Filters", "Dashboards", "Operations"].filter((w) => !nav.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Space header 'Marketing Content' with the Board tab selected", async () => {
      const h = await main(page).getByText("Marketing Content", { exact: true }).first().isVisible().catch(() => false);
      const sel = await selectedTab(page);
      return { pass: h && sel === "Board", detail: `Header: ${h}; selected tab: "${sel}"` };
    });
    await c.check("Board columns TO DO, PLANNING, READY FOR REVIEW, IN REVIEW", async () => {
      const cols = await columnNames(page);
      const fromText = (await lines(main(page))).map((l) => l.toUpperCase());
      const have = cols.length ? cols : fromText;
      const missing = ["TO DO", "PLANNING", "READY FOR REVIEW", "IN REVIEW"].filter((w) => !have.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
  },
});
