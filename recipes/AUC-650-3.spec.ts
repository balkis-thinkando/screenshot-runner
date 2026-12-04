// Lesson:  AUC-650 - Explore Jira Service Management features
//          https://community.atlassian.com/learning/lesson/explore-jira-service-management-features
// Image:   #3 (Human Resources "All* open" queue: List tab, search, Request type / Status / Assignee / More filters,
//          Triage, "3 work items", columns T, Key, P, Request Type, Summary, Reporter, Sentiment; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12F5.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12F5'
// Opens the IT Support (ITS) "All open tickets" queue (stand-in: the test account is not an HR agent). People become
// fake names; rows and the count are masked. Nothing is changed.

import { runRecipe } from "../lib/recipe";
import { checkTexts, jsmTweaks, mainArea, openItsQueue, queueChecks, queueMask } from "../lib/b3-jsm";

runRecipe({
  file: "AUC-650-3",
  assetId: "AT12F5",
  title: "AUC-650 #3 - Queue list view in a service space",
  product: "jira",

  navigate: (page, s) => openItsQueue(page, s),
  tweak: (page, s) => jsmTweaks(page, s),
  mask: queueMask,

  async checks(page, c) {
    await queueChecks(c, page, ["T", "Key", "P", "Request Type", "Summary", "Reporter"]);
    await checkTexts(c, "List tab, filters Request type, Status, Assignee, More filters and Triage", page, ["List", "Request type", "Status", "Assignee", "More filters", "Triage"], mainArea(page));
    await c.check("'Sentiment' column", async () => {
      const t = await mainArea(page).innerText().catch(() => "");
      return { pass: t.includes("Sentiment"), detail: t.includes("Sentiment") ? "Present" : "Missing (queue columns are site configuration)" };
    });
  },
});
