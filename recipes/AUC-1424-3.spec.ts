// Lesson:  AUC-1424 - Use page templates in your Confluence space
//          https://community.atlassian.com/learning/lesson/use-page-templates-in-your-confluence-space
// Image:   #3, section "Blueprints are templates with additional features" (a page made from the Meeting notes
//          template: Date, Participants with an @mention, Goals, Whiteboard, Discussion topics table; outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/yx2e3mcd03i618k305o5hv0jcf66474f.png
// Recipe:  public.screenshot_recipes where asset_id = 'yx2e3mcd03i618k305o5hv0jcf66474f'
// Opens "Weekly sync 8 Dec (test)" in SyncUp (Meeting notes template, batch 5 test data, 8 Dec 2026). The mention of
// the test account is shown as a fake name. The date and publish time are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { FAKE_PEOPLE } from "../lib/tweaks";
import { B5, confPeopleTweaks, openB5Page } from "../lib/b5-conf";

const main = (page: Page) => page.locator("#AkMainContent");
const body = (page: Page) => page.locator('[data-screenshot-area="mn-page"]');
/** Section headings without their emoji. */
const sectionNames = async (page: Page) =>
  (await main(page).locator("h1, h2, h3").allInnerTexts()).map((t) => t.replace(/[^\p{L}\p{N} ]/gu, "").trim()).filter(Boolean);

runRecipe({
  file: "AUC-1424-3",
  assetId: "yx2e3mcd03i618k305o5hv0jcf66474f",
  title: "AUC-1424 #3 - Page made from the Meeting notes template",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.meeting);
    await main(page).getByText("Participants").first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await main(page).getByRole("heading", { name: B5.meeting.title }).first().evaluate((t) => {
      let el: HTMLElement | null = t as HTMLElement;
      while (el && !/Participants/.test(el.innerText)) el = el.parentElement;
      el?.setAttribute("data-screenshot-area", "mn-page");
    });
    await dimAreas(page, [body(page)]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [main(page).locator("time"), main(page).getByText(/^\w{3} \d{1,2}, \d{4}$/), main(page).getByText(/^(Published|Updated) /)],

  async checks(page, c) {
    await c.check("Sections: Date, Participants, Goals, Whiteboard, Discussion topics", async () => {
      const have = await sectionNames(page);
      const want = ["Date", "Participants", "Goals", "Whiteboard", "Discussion topics"];
      const missing = want.filter((w) => !have.includes(w));
      return { pass: !missing.length, detail: `Sections: ${have.filter((h) => h !== B5.meeting.title).join(", ")}${missing.length ? `. Missing or renamed: ${missing.join(", ")}` : ""}` };
    });

    await c.check("Date shown as a date chip", async () => {
      const v = await main(page).locator("time").or(main(page).getByText(/^\w{3} \d{1,2}, \d{4}$/)).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Date present" : "No date" };
    });

    await c.check("Participants list starts with an @mention", async () => {
      // After the people tweaks the mention shows a fake name: look for any of them under Participants
      const t = ((await main(page).innerText()).split(/Participants/)[1] ?? "").split(/Goals/)[0];
      const v = FAKE_PEOPLE.some((n) => t.includes(n));
      return { pass: v, detail: v ? "Mention present" : "No mention under Participants" };
    });

    await c.check("Byline says the page was created with a template", async () => {
      const t = (await main(page).getByText(/created with a template|By /).first().innerText().catch(() => "")).trim();
      const shown = FAKE_PEOPLE.reduce((v, n) => v.replaceAll(n, "<user>"), t);
      return { pass: /template/.test(t), detail: `Byline: ${shown.slice(0, 60) || "none"}` };
    });

    await c.check("Discussion topics table: Time, Item, Presenter, Notes", async () => {
      const t = (await main(page).locator("table").last().locator("th").allInnerTexts().catch(() => [])).map((x) => x.trim());
      const want = ["Time", "Item", "Presenter", "Notes"];
      const missing = want.filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: `Columns: ${t.join(", ") || "none"}` };
    });
  },
});
