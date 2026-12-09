// Lesson:  AUC-3534 - Jira Product Discovery insights
//          https://community.atlassian.com/learning/lesson/jira-product-discovery-insights
// Image:   #1 (What's in an insight?: idea "Add battery saving options" open in the side panel on its Insights tab
//          (Insights 1): Create an insight, "or use the Chrome Extension, Slack app or Teams app", one insight with
//          its text, a link card, Impact and Labels research, update, ux; text, card, Impact and Labels outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/15t342660440d57uvqiju803300fobw3.png
// Recipe:  public.screenshot_recipes where asset_id = '15t342660440d57uvqiju803300fobw3'
// Opens idea MOB-5 "New rewards program" in the JPD space Mobile Application and its Insights tab (the tab only).
// No idea on the site has an insight and the test account cannot add one, so the tab shows the "Capture insights"
// empty state; the insight checks fail with "needs test data". "Create an insight" is never clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts } from "../lib/b3-jsm";
import { spotlight } from "../lib/tweaks";
import { checkVisible, JPD, jpdTweaks, openJpd, safeText } from "../lib/b5-jpdassets";

// The idea tabs are buttons (Dec 2026); the first "Insights" button is the tab, a later one is the field in the panel
const insightsTab = (page: Page) => page.getByRole("button", { name: /^Insights( \d+)?$/ }).first();
const panel = (page: Page) => page.getByRole("button", { name: "Create an insight" }).first().locator("xpath=ancestor::*[contains(., 'Capture insights') or contains(., 'Impact')][1]");
const NEEDS = "needs test data: an insight (text, link card, Impact, Labels) on the idea";

runRecipe({
  file: "AUC-3534-1",
  assetId: "15t342660440d57uvqiju803300fobw3",
  title: "AUC-3534 #1 - JPD idea insight",
  product: "jira",

  async navigate(page, s) {
    await openJpd(page, s, `/browse/${JPD.idea}`, (p) => p.getByRole("button", { name: "Overview", exact: true }));
    await insightsTab(page).click();
    await page.getByRole("button", { name: "Create an insight" }).first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jpdTweaks(page, s);
    const insight = page.locator('[data-testid*="insight"]').filter({ hasText: /Impact/ }).first();
    if (await insight.isVisible().catch(() => false)) await spotlight(page, insight, { markers: false });
  },

  async checks(page, c) {
    await checkVisible(c, "Idea open on the Insights tab", insightsTab(page));
    await c.check("Insights tab shows a count", async () => {
      const t = (await insightsTab(page).innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      const ok = /\d/.test(t);
      return { pass: ok, detail: ok ? `Tab: ${t}` : `Tab shows no count (${NEEDS})` };
    });
    await checkVisible(c, "Create an insight button", page.getByRole("button", { name: "Create an insight" }));
    await checkTexts(c, "Chrome Extension, Slack app, Teams app", page, ["Chrome Extension", "Slack app", "Teams app"]);
    await c.check("Insight with text, link card, Impact and Labels", async () => {
      const t = await safeText(panel(page));
      const ok = t.includes("Impact") && t.includes("Labels");
      return { pass: ok, detail: ok ? "Present" : `Missing: the tab shows the "Capture insights" empty state (${NEEDS})` };
    });
  },
});
