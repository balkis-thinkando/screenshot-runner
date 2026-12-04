// Lesson:  AUC-1391 - Track and support goals across Atlassian products
//          https://community.atlassian.com/learning/lesson/track-and-support-goals-across-atlassian-products
// Image:   #2 (the Projects directory (All projects tab) with the filter bar outlined: Filter by Tag, Status, Goal, Team, Owner, Contributor)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/6sqjbccgc8dw310756j8xktyov012q05.png
// Recipe:  public.screenshot_recipes where asset_id = '6sqjbccgc8dw310756j8xktyov012q05'
// Opens Atlassian Home and its Projects directory. Test data (Dec 2026): the test account has no access to Projects
// (Home sends it to the request-access page), so the recipe stops there as blocked; nothing is requested. Once the
// account has access the rest of the recipe runs. Read only: Create project, Follow and Export CSV are never clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeProfileNames, fakeSignedInUser, FAKE_PEOPLE, hideMessages, renameOrg, spotlightAreas } from "../lib/tweaks";
import { openProjectsDirectory } from "../lib/b4-jadmin";

const FILTERS = ["Filter by Tag", "Status", "Goal", "Team", "Owner", "Contributor"];
/** The more (...) button of the project list, right of Columns. */
const listMore = (page: Page) => page.getByRole("button", { name: /^Columns/ }).first().locator("xpath=following::button[1]");

runRecipe({
  file: "AUC-1391-2",
  assetId: "6sqjbccgc8dw310756j8xktyov012q05",
  title: "AUC-1391 #2 - Projects directory filter bar",
  product: "jira",

  async navigate(page) {
    await openProjectsDirectory(page);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hideMessages(page, ["Apologies, this site"]);
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakeProfileNames(page, FAKE_PEOPLE.filter((n) => n !== FAKE_PEOPLE[4]));
    await anonymize(page, "ER", FAKE_PEOPLE);
    const bar = [page.getByRole("button", { name: /Filter by Tag/ }).first(), page.getByRole("button", { name: /^Contributor/ }).first()];
    await spotlightAreas(page, [bar]);
  },

  // Projects, owners and dates change over time
  mask: (page) => [page.locator("table tbody, [role=grid]").first()],

  async checks(page, c) {
    await c.check("Heading 'Projects' with tabs All projects, Following, Your projects, Archived, Views", async () => {
      const t = await page.locator("main, [role=main]").first().innerText().catch(() => "");
      const missing = ["All projects", "Following", "Your projects", "Archived", "Views"].filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check(`Filter bar: ${FILTERS.join(", ")}`, async () => {
      const missing: string[] = [];
      for (const f of FILTERS) if (!(await page.getByRole("button", { name: new RegExp(`^${f}`) }).first().isVisible().catch(() => false))) missing.push(f);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("List toolbar: Sort, Columns, more (...) button", async () => {
      const cols = await page.getByRole("button", { name: /^Columns/ }).first().isVisible().catch(() => false);
      const more = await listMore(page).isVisible().catch(() => false);
      const sort = await page.getByRole("button", { name: /^Sort/ }).first().isVisible().catch(() => false);
      return { pass: cols && more && sort, detail: `Sort: ${sort}; Columns: ${cols}; more: ${more}` };
    });
  },
});
