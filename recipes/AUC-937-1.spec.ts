// Lesson:  AUC-937 - How do I use Confluence as a knowledge base?
//          https://community.atlassian.com/learning/lesson/how-do-i-use-confluence-as-a-knowledge-base
// Image:   #1 (Help center request form "Get IT help": Raise this request on behalf of, Summary "How to" typed, and the
//          Suggested articles list below it (outlined))
//          https://dam-cdn.atl.orangelogic.com/AssetLink/4888wvf7402uh32q1rk5038ts1yo7fmk.png
// Recipe:  public.screenshot_recipes where asset_id = '4888wvf7402uh32q1rk5038ts1yo7fmk'
// Opens the IT Support portal's "Get IT help" form and types "How to" in Summary. The form is never submitted.
// Needs test data (Dec 2026): the site's Get IT help form has only "Raise this request on behalf of" (no Summary),
// and no knowledge base is linked to ITS, so no articles can be suggested. The signed-in user's name and email in the
// on-behalf field become a fake person.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, jsmTweaks, openAndWait } from "../lib/b3-jsm";
import { areaRect, checkNoEmails, fakeAllEmails, fakeEmail, fakeMyEmail, outlineRects } from "../lib/b4-jsm";

const summary = (page: Page) => page.getByLabel(/^Summary/).first();
const suggested = (page: Page) => page.getByText("Suggested articles").first();

runRecipe({
  file: "AUC-937-1",
  assetId: "4888wvf7402uh32q1rk5038ts1yo7fmk",
  title: "AUC-937 #1 - Suggested articles on a request form",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/servicedesk/customer/portal/1/create/1", (p) => p.getByRole("heading", { name: "Get IT help" }));
    await page.getByText("Raise this request on behalf of").first().waitFor({ timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(2_000);
    // Dec 2026: the test site's "Get IT help" form has no Summary field (only "Raise this request on behalf of")
    if (await summary(page).isVisible().catch(() => false)) {
      await summary(page).click();
      await summary(page).pressSequentially("How to", { delay: 80 });
      await suggested(page).waitFor({ timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(2_000);
      await summary(page).evaluate((el) => el.scrollIntoView({ block: "center" }));
    }
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jsmTweaks(page, s);
    // The on-behalf field shows the signed-in user as a site person (Andrea Wilson, as in the lesson): same fake email
    await fakeMyEmail(page, fakeEmail("Andrea Wilson"));
    await fakeAllEmails(page, fakeEmail("Andrea Wilson"));
    if (await suggested(page).isVisible().catch(() => false)) {
      await outlineRects(page, [await areaRect([suggested(page), suggested(page).locator("xpath=following::*[self::a or self::li][last()]")])]);
    }
  },

  async checks(page, c) {
    await checkTexts(c, "Request type 'Get IT help' selected", page, ["Get IT help"]);
    await checkTexts(c, "Fields: Raise this request on behalf of, Summary, Description", page, ["Raise this request on behalf of", "Summary", "Description"]);
    await c.check("Summary shows 'How to'", async () => {
      if (!(await summary(page).isVisible().catch(() => false))) return { pass: false, detail: "Test data: the site's Get IT help form has no Summary field" };
      const v = await summary(page).inputValue().catch(() => "");
      return { pass: v === "How to", detail: `Summary: "${v}"` };
    });
    await c.check("Suggested articles listed under Summary", async () => {
      const v = await suggested(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Test data: no knowledge base linked to ITS, so no articles are suggested" };
    });
    await checkNoEmails(c, page);
  },
});
