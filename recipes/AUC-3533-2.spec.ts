// Lesson:  AUC-3533 - Create ideas in Jira Product Discovery
//          https://community.atlassian.com/learning/lesson/create-ideas-in-jira-product-discovery
// Image:   #2 (Create an idea within a space: "All ideas" view grouped by Roadmap (Now, Next, Later, Won't do), columns
//          Summary, Theme, Insights, Impact, Effort, Roadmap; the Create button outlined with an arrow)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/2i8n0xj54n62pim8j84q7n507d3slo51.png
// Recipe:  public.screenshot_recipes where asset_id = '2i8n0xj54n62pim8j84q7n507d3slo51'
// Opens the "All Ideas" view of the JPD space Mobile Application (MOB) and closes the JPD Premium welcome dialog.
// The test account is a JPD contributor (no Create permission in MOB), so the view has no Create button and nothing
// is outlined; the Create check fails until the account gets JPD creator access.

import { runRecipe } from "../lib/recipe";
import { checkTexts } from "../lib/b3-jsm";
import { spotlight } from "../lib/tweaks";
import { checkVisible, JPD, JPD_NOT_CREATOR, jpdMain, jpdTweaks, openJpd, viewButton } from "../lib/b5-jpdassets";

runRecipe({
  file: "AUC-3533-2",
  assetId: "2i8n0xj54n62pim8j84q7n507d3slo51",
  title: "AUC-3533 #2 - JPD view Create button",
  product: "jira",

  async navigate(page, s) {
    await openJpd(page, s, JPD.allIdeas, (p) => p.getByText(JPD.ideaName).first());
  },

  async tweak(page, s) {
    await jpdTweaks(page, s);
    const create = viewButton(page, "Create");
    if (await create.isVisible().catch(() => false)) await spotlight(page, create, { markers: false });
  },

  async checks(page, c) {
    await checkVisible(c, "Create button in the view toolbar", viewButton(page, "Create"), JPD_NOT_CREATOR);
    await checkVisible(c, "Group by Roadmap", viewButton(page, /^Group by/), JPD_NOT_CREATOR);
    await c.check("Columns Summary, Theme, Insights, Impact, Effort, Roadmap", async () => {
      const t = await page.locator('[data-testid$="data-grid-header-row"]').first().innerText().catch(() => "");
      const missing = ["Summary", "Theme", "Insights", "Impact", "Effort", "Roadmap"].filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}; shown: ${t.replace(/\n/g, " | ")} (needs test data: JPD fields)` : "All present" };
    });
    await checkTexts(c, "Ideas listed (New rewards program, Express checkout, Improve waiting list experience, Refactor user profile data)", page,
      ["New rewards program", "Express checkout", "Improve waiting list experience", "Refactor user profile data"], jpdMain(page));
  },
});
