// Lesson:  AUC-737 - Configure release planning in Jira
//          https://community.atlassian.com/learning/lesson/configure-release-planning-in-jira
// Image:   #1, section "Create a release in a plan" (plan Timeline; the pointer is on a release marker above the
//          timeline, showing "Alpha Release (12/22/2025)" and the release's vertical line; an arrow points at it)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/r5d8f18ibj721b8jv3w3j65ac1221o31
// Recipe:  public.screenshot_recipes where asset_id = 'r5d8f18ibj721b8jv3w3j65ac1221o31'
// Opens "Platform delivery plan (test)" (plan 79, test data: plan-only release "Alpha Release (test)", Dec 14 2026
// to Jan 22 2027) on its Timeline and points at the release marker (hovering scrolls the timeline to it). Nothing is
// clicked or saved.

import { runRecipe } from "../lib/recipe";
import { openPlan79, plan79HeaderChecks, PLAN79, planTweaks, plan5Ui } from "../lib/b5-jplans";

runRecipe({
  file: "AUC-737-1",
  assetId: "r5d8f18ibj721b8jv3w3j65ac1221o31",
  title: "AUC-737 #1 - Release marker on the plan timeline",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s);
    const marker = page.locator(plan5Ui.releaseMarker).first();
    await marker.waitFor({ state: "attached", timeout: 30_000 });
    await marker.hover();
    await page.locator('[role="tooltip"]').filter({ hasText: PLAN79.release }).first().waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
    // The tweaks move nothing, but make sure the pointer is still on the marker for the capture
    await page.locator(plan5Ui.releaseMarker).first().hover();
    await page.waitForTimeout(800);
  },

  mask: (page) => [page.locator(plan5Ui.rows)],

  async checks(page, c) {
    await plan79HeaderChecks(page, c);
    await c.check(`Release marker above the timeline with tooltip "${PLAN79.release} (MM/DD/YYYY)"`, async () => {
      const tip = (await page.locator('[role="tooltip"]:visible').allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
      const ok = tip.some((t) => t.startsWith(PLAN79.release) && /\(\d{2}\/\d{2}\/\d{4}\)$/.test(t));
      return { pass: ok, detail: `Tooltip: ${tip.join(" | ") || "none"}` };
    });
    await c.check("Release line down the timeline at the release date", async () => {
      const bar = page.locator('[data-testid="portfolio-3-portfolio.app-simple-plans.main.tabs.roadmap.timeline.release-bar.div"]');
      const b = await bar.first().boundingBox().catch(() => null);
      return { pass: !!b && b.height > 100, detail: b && b.height > 100 ? `Line ${Math.round(b.height)}px high` : "UI change: no vertical line down the timeline on hover, only the marker and tooltip" };
    });
  },
});
