// Lesson:  AUC-3532 - How to create a roadmap in Jira Product Discovery
//          https://community.atlassian.com/learning/lesson/how-to-create-a-roadmap-in-jira-product-discovery
// Image:   #1 (Add view restrictions to roadmaps: board view "Roadmap Board View" (columns Now, Next, Later,
//          Launched, cards with Goals); the view restrictions (lock) button in the view header outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/b334xiwqjs4qafg6478o03anu3jo142t.png
// Recipe:  public.screenshot_recipes where asset_id = 'b334xiwqjs4qafg6478o03anu3jo142t'
// Closest real screen: the "All Ideas" list view of the JPD space Mobile Application (MOB), the only view on the site.
// There is no board view (needs test data), and the test account is a JPD contributor, so the header shows no view
// restrictions (lock) button; both checks fail until then. The lock is outlined when it appears.

import { runRecipe } from "../lib/recipe";
import { checkTexts } from "../lib/b3-jsm";
import { spotlight } from "../lib/tweaks";
import { buttonNames, checkVisible, JPD, JPD_NOT_CREATOR, jpdMain, jpdTweaks, openJpd } from "../lib/b5-jpdassets";

const lock = (page: import("@playwright/test").Page) =>
  page.locator('[data-testid="polaris-component-view-header.ui.header"]').getByRole("button", { name: /restrict|access|lock/i }).first();

runRecipe({
  file: "AUC-3532-1",
  assetId: "b334xiwqjs4qafg6478o03anu3jo142t",
  title: "AUC-3532 #1 - JPD view restrictions button",
  product: "jira",

  async navigate(page, s) {
    await openJpd(page, s, JPD.allIdeas, (p) => p.getByText(JPD.ideaName).first());
  },

  async tweak(page, s) {
    await jpdTweaks(page, s);
    if (await lock(page).isVisible().catch(() => false)) await spotlight(page, lock(page), { markers: false });
  },

  async checks(page, c) {
    await c.check("Board view with columns Now, Next, Later, Launched", async () => {
      const t = await jpdMain(page).innerText().catch(() => "");
      const missing = ["Now", "Next", "Later", "Launched"].filter((x) => !new RegExp(`(^|\\n)${x}(\\n|$)`).test(t));
      return { pass: !missing.length, detail: missing.length ? "needs test data: a JPD board view grouped by Roadmap (the space has only the All Ideas list view)" : "Present" };
    });
    await c.check("View restrictions (lock) button in the view header", async () => {
      const v = await lock(page).isVisible().catch(() => false);
      const names = await buttonNames(page.locator('[data-testid="polaris-component-view-header.ui.header"]').first());
      return { pass: v, detail: v ? "Present" : `Missing (${JPD_NOT_CREATOR}); header buttons: ${names.join(", ").slice(0, 200)}` };
    });
    await checkVisible(c, "Share button", jpdMain(page).getByRole("button", { name: "Share", exact: true }));
    await checkTexts(c, "Breadcrumb and view title", page, [JPD.name, "All Ideas"], jpdMain(page));
  },
});
