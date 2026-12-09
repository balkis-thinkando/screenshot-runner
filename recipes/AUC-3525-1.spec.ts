// Lesson:  AUC-3525 - How to get started with Jira Product Discovery
//          https://community.atlassian.com/learning/lesson/how-to-get-started-with-jira-product-discovery
// Image:   #1 (Navigate around Jira Product Discovery: "All Ideas" list view of a JPD space with the sidebar open
//          (Recent, Starred, the space's views: All Ideas, Prioritized Backlog, Goal/Idea Alignment, Prioritization,
//          Product Roadmap, Roadmap Board View, Product Timeline, Roadmaps, New View, Create a view), toolbar Create,
//          Group by Goals, Filter 1, Sort 1, Fields 16, column headers Summary, Status, Impact, Effort, Value and ideas
//          grouped by goal; outlined: sidebar toggle, Recent/Starred, views list, Filter/Sort, Fields, header row, list)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/y7kjuu22811p3iwc26570gg365218o35.png
// Recipe:  public.screenshot_recipes where asset_id = 'y7kjuu22811p3iwc26570gg365218o35'
// Opens the "All Ideas" view of the JPD space Mobile Application (MOB) and closes the JPD Premium welcome dialog.
// Stand-in: MOB has only the All Ideas view (fields Summary, Comments, Insights, Labels) and the test account is a JPD
// contributor, so Create, Group by, Fields and Create a view are not shown. Outlines what exists.

import { runRecipe } from "../lib/recipe";
import { checkTexts } from "../lib/b3-jsm";
import { spotlightAreas } from "../lib/tweaks";
import { visibleAreas } from "../lib/b3-jsm";
import { checkVisible, JPD, JPD_NOT_CREATOR, jpdMain, jpdTweaks, openJpd, viewButton } from "../lib/b5-jpdassets";

runRecipe({
  file: "AUC-3525-1",
  assetId: "y7kjuu22811p3iwc26570gg365218o35",
  title: "AUC-3525 #1 - JPD All Ideas view and navigation",
  product: "jira",

  async navigate(page, s) {
    await openJpd(page, s, JPD.allIdeas, (p) => p.getByText(JPD.ideaName).first());
  },

  async tweak(page, s) {
    await jpdTweaks(page, s);
    const areas = await visibleAreas([
      page.getByRole("button", { name: /Collapse sidebar/ }),
      [page.getByRole("button", { name: "Recent", exact: true }), page.getByRole("button", { name: "Starred", exact: true })],
      page.locator('[data-testid*="jpd-nav-views.ui.menu-items.views.view-item"]'),
      [viewButton(page, "Filter"), viewButton(page, "Sort")],
      page.locator('[data-testid$="data-grid-header-row"]'),
      page.locator('[data-testid$="data-grid-scrollable-area"]'),
    ]);
    await spotlightAreas(page, areas);
  },

  async checks(page, c) {
    await checkVisible(c, "View title All Ideas with idea count", jpdMain(page).getByText(/^\d+ ideas?$/));
    await checkTexts(c, "Sidebar Recent and Starred", page, ["Recent", "Starred"]);
    await checkVisible(c, "Space views in the sidebar (All Ideas)", page.locator('[data-testid*="jpd-nav-views.ui.menu-items.views.view-item"]'));
    await checkVisible(c, "Sidebar Create a view", page.getByText("Create a view"), `only one view; ${JPD_NOT_CREATOR}`);
    await checkVisible(c, "Toolbar Filter", viewButton(page, "Filter"));
    await checkVisible(c, "Toolbar Sort", viewButton(page, "Sort"));
    await checkVisible(c, "Toolbar Create", viewButton(page, "Create"), JPD_NOT_CREATOR);
    await checkVisible(c, "Toolbar Group by", viewButton(page, /^Group by/), JPD_NOT_CREATOR);
    await checkVisible(c, "Toolbar Fields", viewButton(page, /^Fields/), JPD_NOT_CREATOR);
    await checkVisible(c, "Find an idea in this view", jpdMain(page).getByPlaceholder("Find an idea in this view"));
    await c.check("Columns Summary, Status, Impact, Effort, Value", async () => {
      const t = await page.locator('[data-testid$="data-grid-header-row"]').first().innerText().catch(() => "");
      const missing = ["Summary", "Status", "Impact", "Effort", "Value"].filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}; shown: ${t.replace(/\n/g, " | ")} (needs test data: JPD fields and a view)` : "All present" };
    });
    await checkTexts(c, "Ideas listed (New rewards program, Express checkout, Improve waiting list experience)", page, ["New rewards program", "Express checkout", "Improve waiting list experience"], jpdMain(page));
  },
});
