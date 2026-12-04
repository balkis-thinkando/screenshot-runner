// Lesson:  AUC-408 - Create team calendars in Confluence
//          https://community.atlassian.com/learning/lesson/create-team-calendars-in-confluence
// Image:   #1, the space Calendars page in month view: the Marketing calendar with Birthdays, Events, Leave and
//          Travel event types on the left, the month grid with events, Today, arrows, Month, Add event (no outline)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/11ka1yl742ii552djh4c4835ktkbi4c0.png
// Recipe:  public.screenshot_recipes where asset_id = '11ka1yl742ii552djh4c4835ktkbi4c0'
// Opens the SyncUp Calendars page (the lesson uses a Marketing space). No space on the test site has a calendar
// (3 Dec 2026), so the calendar list shows its empty state and the calendar checks fail until one is added
// (test data). Nothing is created. The month changes every run, so the month heading and grid are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { SPACE } from "../lib/b3-conf";
import { hideSideButtons, openWikiPath } from "../lib/b4-cspace";

const main = (page: Page) => page.locator("#AkMainContent");
const button = (page: Page, name: string | RegExp) => main(page).getByRole("button", { name }).first();

runRecipe({
  file: "AUC-408-1",
  assetId: "11ka1yl742ii552djh4c4835ktkbi4c0",
  title: "AUC-408 #1 - Space calendars month view",
  product: "confluence",

  async navigate(page, s) {
    await openWikiPath(page, s, `/spaces/${SPACE.key}/calendars`, main(page).getByRole("heading", { name: "Calendars" }).first(), "the space Calendars page");
    await button(page, "Today").waitFor({ timeout: 30_000 }).catch(() => {});
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideSideButtons(page);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [main(page).getByRole("heading").filter({ hasText: /\d{4}/ }), main(page).getByRole("link", { name: /^\d{1,2}$/ })],

  async checks(page, c) {
    await c.check("Calendars heading with an add (+) button", async () => {
      const add = await button(page, /^Add calendar$/).isVisible().catch(() => false);
      return { pass: add, detail: add ? "Present" : "No Add calendar button" };
    });

    await c.check("Month view controls: Today, previous, next, Month", async () => {
      const today = await button(page, "Today").isVisible().catch(() => false);
      const prev = await button(page, /previous/i).isVisible().catch(() => false);
      const next = await button(page, /next/i).isVisible().catch(() => false);
      const view = (await main(page).getByRole("combobox", { name: /view/i }).first().locator("xpath=..").innerText().catch(() => "")).trim();
      const month = /Month/.test(view) || (await main(page).getByText("Month", { exact: true }).first().isVisible().catch(() => false));
      return { pass: today && prev && next && month, detail: `Today: ${today}; previous: ${prev}; next: ${next}; Month view: ${month}` };
    });

    await c.check("Add event button", async () => {
      const v = await button(page, /^Add event/).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "No Add event button (shows only when the space has a calendar: test data)" };
    });

    await c.check("Test data: a space calendar with event types Birthdays, Events, Leave, Travel", async () => {
      const empty = await main(page).getByText(/haven.t created or added any existing calendars/).isVisible().catch(() => false);
      const text = await main(page).innerText().catch(() => "");
      const missing = ["Birthdays", "Events", "Leave", "Travel"].filter((t) => !new RegExp(`^${t}$`, "m").test(text));
      return { pass: !empty && !missing.length, detail: empty ? "No calendar in the space (empty state: Add new calendar, Add existing calendar)" : missing.length ? `Event types missing: ${missing.join(", ")}` : "All present" };
    });

    await c.check("Week days Sun to Sat across the grid", async () => {
      const text = await main(page).innerText().catch(() => "");
      const missing = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].filter((d) => !new RegExp(`^${d}$`, "m").test(text));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
  },
});
