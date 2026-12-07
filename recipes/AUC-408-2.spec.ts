// Lesson:  AUC-408 - Create team calendars in Confluence
//          https://community.atlassian.com/learning/lesson/create-team-calendars-in-confluence
// Image:   #2, the Create event dialog over the Calendars page, filled in: Calendar Marketing, Event type Events,
//          Title "Team Anniversary Dinner", start and end date, All day event, Repeat event, Reminder, Notify
//          watchers via email, Advanced, Cancel and Save (dialog outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/1e62qd2b2sw224uer6j3hmnra7jr0q0t.png
// Recipe:  public.screenshot_recipes where asset_id = '1e62qd2b2sw224uer6j3hmnra7jr0q0t'
// Opens the SyncUp Calendars page and, when the space has a calendar, opens Add event and types the lesson's title
// into the dialog (never saved: the test closes the browser). No space on the test site has a calendar (3 Dec 2026),
// so there is no Add event button and the run is blocked (test data: add a space calendar to SyncUp).

import { Page } from "@playwright/test";
import { Blocked, runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, SPACE } from "../lib/b3-conf";
import { hideSideButtons, openWikiPath } from "../lib/b4-cspace";

const main = (page: Page) => page.locator("#AkMainContent");
const dialog = (page: Page) => page.getByRole("dialog").filter({ hasText: "Create event" }).last();

runRecipe({
  file: "AUC-408-2",
  assetId: "1e62qd2b2sw224uer6j3hmnra7jr0q0t",
  title: "AUC-408 #2 - Create event dialog",
  product: "confluence",

  async navigate(page, s) {
    await openWikiPath(page, s, `/spaces/${SPACE.key}/calendars`, main(page).getByRole("heading", { name: "Calendars" }).first(), "the space Calendars page");
    const add = main(page).getByRole("button", { name: /^Add event/ }).first();
    await add.waitFor({ timeout: 15_000 }).catch(() => {});
    if (!(await add.isVisible().catch(() => false))) throw new Blocked("Test data: the SyncUp space has no calendar, so there is no Add event button (add a space calendar)");
    await add.click();
    await dialog(page).waitFor({ timeout: 15_000 });
    await dialog(page).getByRole("textbox", { name: /^Title/ }).first().fill("Team Anniversary Dinner");
    await page.waitForTimeout(800);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideSideButtons(page);
    await dimAreas(page, [dialog(page)]);
    await page.mouse.move(1279, 799);
  },

  // Default dates are the day of the run
  mask: (page) => [dialog(page).getByRole("textbox", { name: /date/i })],

  async checks(page, c) {
    await c.check("Fields: Calendar, Event type, Title, Start date, End date", async () => {
      const text = await dialog(page).innerText();
      const missing = ["Calendar", "Event type", "Title", "Start date", "End date"].filter((f) => !text.includes(f));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });

    await c.check("Options: All day event, Repeat event, Reminder, Notify watchers via email, Advanced", async () => {
      const text = await dialog(page).innerText();
      const missing = ["All day event", "Repeat event", "Reminder", "Notify watchers via email", "Advanced"].filter((f) => !text.includes(f));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });

    await c.check("Cancel and Save buttons", async () => {
      const cancel = await dialog(page).getByRole("button", { name: "Cancel" }).isVisible().catch(() => false);
      const save = await dialog(page).getByRole("button", { name: "Save" }).isVisible().catch(() => false);
      return { pass: cancel && save, detail: `Cancel: ${cancel}; Save: ${save}` };
    });
  },
});
