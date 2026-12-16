// Lesson:  AUC-1358 - Explore ITSM practices
//          https://community.atlassian.com/t5/custom/page/page-id/explore-itsm-practices
// Image:   #2, section "How does Atlassian support ITSM?" (service space queue "All open" in the new navigation:
//          List tab, search, Request type, Status, Assignee, More filters, Triage; Key, Summary, Reporter, Assignee,
//          Status columns; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/xug2frbye1q38td3b3220nyq4f21ybw4
// Recipe:  public.screenshot_recipes where asset_id = 'xug2frbye1q38td3b3220nyq4f21ybw4'
// Opens the IT Support (ITS) "All open tickets" queue, a stand-in for the lesson's "Acme Incidents" space.
// People become fake names; the rows and the count are masked.

import { runRecipe } from "../lib/recipe";
import { jsmTweaks, openItsQueue, queueChecks, queueMask, checkTexts, mainArea, sidebarItem } from "../lib/b3-jsm";

runRecipe({
  file: "AUC-1358-2",
  assetId: "xug2frbye1q38td3b3220nyq4f21ybw4",
  title: "AUC-1358 #2 - Service space 'All open' queue",
  product: "jira",

  async navigate(page, s) {
    await openItsQueue(page, s);
    await page.mouse.move(1279, 799);
  },
  tweak: (page, s) => jsmTweaks(page, s),
  mask: queueMask,

  async checks(page, c) {
    await queueChecks(c, page, ["Key", "Summary", "Reporter", "Assignee", "Status"]);
    await c.check("'List' view tab", async () => {
      const v = await mainArea(page).getByText("List", { exact: true }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await checkTexts(c, "Filters: Request type, Status, Assignee, More filters; Triage button", page, ["Request type", "Status", "Assignee", "More filters", "Triage"], mainArea(page));
    await c.check("Sidebar: Queues with All open, Assigned to me, Unassigned, Resolved", async () => {
      const want = ["Queues", "Assigned to me", "Resolved"];
      const missing: string[] = [];
      for (const w of want) if (!(await sidebarItem(page, w).isVisible().catch(() => false))) missing.push(w);
      const unassigned = await page.getByText(/^Unassigned( work items)?$/).first().isVisible().catch(() => false);
      if (!unassigned) missing.push("Unassigned");
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (test data: the IT Support space has its own queue names)` : "All present" };
    });
    await c.check("No 'Ask AI' button before the search box (the lesson has none)", async () => {
      const ai = await mainArea(page).getByRole("button", { name: /^(Ask )?AI$/ }).first().isVisible().catch(() => false);
      return { pass: !ai, detail: ai ? "UI change: an 'Ask AI' button now sits before the search box" : "None" };
    });
    await c.check("Work item count ('N work items')", async () => {
      const v = await page.getByText(/^\d+ work items?$/).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
