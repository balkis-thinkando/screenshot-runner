// Lesson:  AUC-3533 - Create ideas in Jira Product Discovery
//          https://community.atlassian.com/learning/lesson/create-ideas-in-jira-product-discovery
// Image:   #1 (The anatomy of an idea: idea "New rewards program" (IAD-2) open in full view next to the sidebar:
//          buttons Move, Clone, Merge, Archive; description Hypothesis / Validation / Decision; tabs Comments,
//          Insights, Delivery, History at the bottom; right panel Pinned fields (Theme, Roadmap, Impact score, Customer
//          segments, Value, Documents), Fields in this view, Available fields; those four areas outlined with markers)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/5ti722i68801co548a5674hbh4r850q1.png
// Recipe:  public.screenshot_recipes where asset_id = '5ti722i68801co548a5674hbh4r850q1'
// Opens idea MOB-5 "New rewards program" in the JPD space Mobile Application (/browse/MOB-5 opens it in full view)
// and closes the JPD Premium welcome dialog. Dec 2026 UI: the tabs (Overview, Comments, Insights, Delivery, History)
// are buttons above the description. The test account is a JPD contributor, so Move, Clone, Merge and Archive are not shown,
// and the space has no pinned fields. Outlines the description, the tabs and the fields panel.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, visibleAreas } from "../lib/b3-jsm";
import { spotlightAreas } from "../lib/tweaks";
import { checkVisible, JPD, JPD_NOT_CREATOR, jpdTweaks, openJpd } from "../lib/b5-jpdassets";

// The idea tabs are buttons (Dec 2026); the first "Insights" button is the tab, a later one is the field in the panel
const tab = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^${name}( \\d+)?$`) }).first();
const description = (page: Page) =>
  page.getByText("Hypothesis", { exact: false }).first().locator("xpath=ancestor::*[contains(., 'We will move this feature')][1]");
const fieldsPanel = (page: Page) =>
  page.getByText("Fields in this view", { exact: true }).first().locator("xpath=ancestor::*[contains(., 'Available fields')][1]");

runRecipe({
  file: "AUC-3533-1",
  assetId: "5ti722i68801co548a5674hbh4r850q1",
  title: "AUC-3533 #1 - JPD idea anatomy",
  product: "jira",

  async navigate(page, s) {
    await openJpd(page, s, `/browse/${JPD.idea}`, (p) => p.getByRole("button", { name: "Overview", exact: true }));
  },

  async tweak(page, s) {
    await jpdTweaks(page, s);
    const tabs = ["Overview", "Comments", "Insights", "Delivery", "History"].map((n) => tab(page, n));
    await spotlightAreas(page, await visibleAreas([description(page), tabs, fieldsPanel(page)]));
  },

  async checks(page, c) {
    await checkVisible(c, "Idea title New rewards program", page.getByText(JPD.ideaName, { exact: true }));
    await checkTexts(c, "Description sections Hypothesis, Validation, Decision", page, ["Hypothesis", "Validation", "Decision"]);
    await c.check("Tabs Comments, Insights, Delivery, History", async () => {
      const missing = [];
      for (const n of ["Comments", "Insights", "Delivery", "History"]) if (!(await tab(page, n).isVisible().catch(() => false))) missing.push(n);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present (Dec 2026: above the description, with an Overview tab)" };
    });
    await c.check("Buttons Move, Clone, Merge, Archive", async () => {
      const missing = [];
      for (const n of ["Move", "Clone", "Merge", "Archive"]) if (!(await page.getByRole("button", { name: n, exact: true }).first().isVisible().catch(() => false))) missing.push(n);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (${JPD_NOT_CREATOR})` : "All present" };
    });
    await checkVisible(c, "Right panel Pinned fields", page.getByText("Pinned fields", { exact: true }), "needs test data: pinned fields (Theme, Roadmap, Impact score...) in the space");
    await checkTexts(c, "Right panel Fields in this view and Available fields", page, ["Fields in this view", "Available fields"]);
  },
});
