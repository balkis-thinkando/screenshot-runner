// Lesson:  AUC-3529 - How to connect discovery and delivery in Jira
//          https://community.atlassian.com/learning/lesson/how-to-connect-discovery-and-delivery-in-jira
// Image:   #1 (Move ideas forward with delivery tickets: delivery work item MP-9 "Project plan and brief finalization"
//          (Mobile Program) whose description shows the idea "IAD-2: New rewards program" (Hypothesis, Validation,
//          Decision); right side status Done, Details (Assignee, Reporter, Development, Releases, Labels, Goals,
//          Priority); no outline)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/85ewu5wt5pq8sbx8d1bd26w38vucpg5e.png
// Recipe:  public.screenshot_recipes where asset_id = '85ewu5wt5pq8sbx8d1bd26w38vucpg5e'
// Opens delivery work item MOBL-10 (Mobile Dev), linked to idea MOB-5 "New rewards program" in the JPD space Mobile
// Application. Dec 2026 UI: the linked idea is listed in an "Ideas" section below the description; the description is
// empty (the lesson's item has the idea pasted into its description). Display only: fake people.

import { runRecipe } from "../lib/recipe";
import { checkTexts, settle } from "../lib/b3-jsm";
import { openSignedIn } from "../lib/jira";
import { checkVisible, closeDialogs, DELIVERY_ITEM, JPD, jpdTweaks, safeText } from "../lib/b5-jpdassets";

runRecipe({
  file: "AUC-3529-1",
  assetId: "85ewu5wt5pq8sbx8d1bd26w38vucpg5e",
  title: "AUC-3529 #1 - Delivery work item with linked idea",
  product: "jira",

  async navigate(page, s) {
    await openSignedIn(page, s, `/browse/${DELIVERY_ITEM}`);
    await page.getByRole("heading", { name: "Description" }).or(page.getByText("Description", { exact: true })).first().waitFor({ timeout: 90_000 });
    await page.getByText(JPD.ideaName).first().waitFor({ timeout: 30_000 }).catch(() => {});
    await closeDialogs(page);
    await settle(page, 2_000);
  },

  async tweak(page, s) {
    await jpdTweaks(page, s);
  },

  async checks(page, c) {
    await checkTexts(c, "Breadcrumb space and work item key", page, ["Mobile Dev", DELIVERY_ITEM]);
    await checkTexts(c, "Description heading", page, ["Description"]);
    await checkVisible(c, "Linked idea New rewards program shown on the work item", page.getByText(JPD.ideaName));
    await c.check("Idea shown in the description (key, title, Hypothesis)", async () => {
      const t = await safeText(page.locator("main, [role=main]").first());
      const ok = t.includes("Hypothesis");
      return { pass: ok, detail: ok ? "Present" : "The description is empty; the linked idea is listed in an Ideas section below it (Dec 2026)" };
    });
    await checkTexts(c, "Details: Assignee, Reporter, Labels", page, ["Details", "Assignee", "Reporter", "Labels"]);
    await checkVisible(c, "Status button", page.locator('[data-testid*="status"]').getByRole("button").first());
  },

  mask: (page) => [page.getByText(/Agent sessions/).locator("xpath=..")],
});
