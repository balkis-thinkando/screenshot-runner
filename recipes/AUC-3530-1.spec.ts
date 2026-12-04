// Lesson:  AUC-3530 - Create a Jira Service Management Assets field
//          https://community.atlassian.com/learning/lesson/create-a-jira-service-management-assets-field
// Image:   #1 (Customer portal, request form "Report broken asset": Raise this request on behalf of, Summarize the
//          problem, and the Assets field "Which of your assets is this impacting?" open as a select with "1 search
//          result" (laptop LAP-121-APP-0012, MacBook Pro); the field and its results outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT1D924.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT1D924'
// Opens the same request type on the test site (ITS portal, Report broken asset, request type 13) and opens the Assets
// field "Which of your assets is this impacting?" (customfield_10143). Nothing is typed or sent.
// UI change (Dec 2026): the field is an "Add objects" button that opens a search popup, not a select.
// Test data: the field finds no objects for the test account (the lesson shows one laptop).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { moreTime } from "../lib/b4-assets";
import { openAndWait, textOf } from "../lib/b3-jsm";
import { spotlightAreas, anonymize, fakeSignedInUser, renameOrg, FAKE_PEOPLE } from "../lib/tweaks";
import { fakeSiteUsers } from "../lib/b3-jsm";

const LABEL = "Which of your assets is this impacting?";
const label = (page: Page) => page.getByText(LABEL, { exact: true }).first();
const addObjects = (page: Page) => page.getByRole("button", { name: "Add objects" }).first();
/** The object search popup: the box around the "Showing N results" line that holds the search input. */
const popup = (page: Page) => page.getByText(/Showing \d+ results?|\d+ search results?/).first().locator("xpath=ancestor::*[.//input][1]");

runRecipe({
  file: "AUC-3530-1",
  assetId: "AT1D924",
  title: "AUC-3530 #1 - Assets field on a portal request form",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openAndWait(page, s, "/servicedesk/customer/portal/1/create/13", (p) => p.getByText(LABEL));
    // The lesson shows the form scrolled so the Assets field is in the middle of the window
    await label(page).evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(800);
    await addObjects(page).click();
    await popup(page).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(3_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[5]);
    await fakeSiteUsers(page, FAKE_PEOPLE.filter((n) => n !== FAKE_PEOPLE[5]));
    await anonymize(page, "KC", FAKE_PEOPLE);
    await spotlightAreas(page, [[label(page), popup(page)]]);
  },

  async checks(page, c) {
    await c.check("Request type 'Report broken asset'", async () => {
      const v = await page.getByText("Report broken asset").first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await c.check("Fields: Raise this request on behalf of, Summarize the problem, the Assets field", async () => {
      const text = await textOf(page.locator("main, body").first());
      const missing = ["Raise this request on behalf of", "Summarize the problem", LABEL].filter((t) => !text.includes(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Assets field is a searchable select", async () => {
      const button = await addObjects(page).isVisible().catch(() => false);
      const search = await popup(page).getByPlaceholder(/Search/).first().isVisible().catch(() => false);
      return { pass: !button && search, detail: `UI change: the field is an "Add objects" button (${button}) opening a popup with a search box (${search}), the lesson shows a select with "Search..."` };
    });
    await c.check("Search lists the user's laptop (1 search result)", async () => {
      const t = (await textOf(popup(page))).replace(/\s+/g, " ");
      const m = t.match(/Showing (\d+) results?|(\d+) search results?/);
      const n = m ? Number(m[1] ?? m[2]) : -1;
      return { pass: n >= 1, detail: n >= 1 ? `${n} results` : `Test data: ${m ? m[0] : "no result count"} (no Assets objects in the field's scope for the test account)` };
    });
  },
});
