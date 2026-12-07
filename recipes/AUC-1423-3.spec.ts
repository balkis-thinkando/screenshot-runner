// Lesson:  AUC-1423 - Maintain pages in a Confluence space
//          https://community.atlassian.com/learning/lesson/maintain-pages-in-a-confluence-space
// Image:   #3, Space settings > Content > Attachments: the sidebar link and the attachments list (Filter By File
//          Extension, Filter By Label, Filter; columns Name, Size, Creator, Creation Date, Last Modification Date,
//          Labels, Attached To), both outlined
//          https://dam-cdn.atl.orangelogic.com/AssetLink/1b146g6v0r41fpkbw620l84m3213jhmr.png
// Recipe:  public.screenshot_recipes where asset_id = '1b146g6v0r41fpkbw620l84m3213jhmr'
// SyncUp has no attachments, so this opens the Attachments list of the NimbusStack (MPA) space, which has one
// (the lesson's Employee Onboarding space lists six images). Nothing is filtered or edited. The creator is a fake name.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, fakePeopleLinks, navLink } from "../lib/b3-conf";
import { markCommonBox, navSelected, OTHER_SPACE, openSettingsPath } from "../lib/b4-cspace";

// The legacy Attachments page has no main landmark
const main = (page: Page) => page.locator("body");
const area = (page: Page) => page.locator('[data-screenshot-area="attachments"]');

runRecipe({
  file: "AUC-1423-3",
  assetId: "1b146g6v0r41fpkbw620l84m3213jhmr",
  title: "AUC-1423 #3 - Space attachments list",
  product: "confluence",

  async navigate(page, s) {
    await openSettingsPath(page, s, `/spaces/listattachmentsforspace.action?key=${OTHER_SPACE.key}`, "Attachments", "Content");
    await main(page).getByRole("button", { name: "Filter", exact: true }).waitFor({ timeout: 30_000 }).catch(() => {});
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakePeopleLinks(page);
    await anonymize(page, "ER", FAKE_PEOPLE);
    const h = main(page).locator("h1, h2").filter({ hasText: /^\s*Attachments\s*$/ }).first();
    const last = main(page).locator("table").filter({ hasText: "Attached To" }).last();
    await markCommonBox(page, [h, last], "attachments");
    await dimAreas(page, [navLink(page, "Attachments"), [h, last]]);
    await page.mouse.move(1279, 799);
  },

  // Dates of the listed files
  mask: (page) => [main(page).locator("table tbody tr").filter({ hasNot: page.locator("th") })],

  async checks(page, c) {
    await c.check("Filter By File Extension, Filter By Label and a Filter button", async () => {
      const ext = await main(page).getByRole("textbox", { name: /Filter By File Extension/ }).isVisible().catch(() => false);
      const lab = await main(page).getByRole("textbox", { name: /Filter By Label/ }).isVisible().catch(() => false);
      const btn = await main(page).getByRole("button", { name: "Filter", exact: true }).isVisible().catch(() => false);
      return { pass: ext && lab && btn, detail: `File extension box: ${ext}; label box: ${lab}; Filter button: ${btn}` };
    });

    await c.check("Columns: Name, Size, Creator, Creation Date, Last Modification Date, Labels, Attached To", async () => {
      const text = (await area(page).innerText().catch(() => "")).replace(/\s+/g, " ");
      const missing = ["Name", "Size", "Creator", "Creation Date", "Last Modification Date", "Labels", "Attached To"].filter((c) => !text.includes(c));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });

    await c.check("Test data: several attachments listed (the lesson shows six)", async () => {
      const n = await main(page).locator('a[href*="/download/attachments/"]').count();
      return { pass: n >= 3, detail: `${n} attachment(s) in space ${OTHER_SPACE.key}` };
    });

    await c.check("Content > Attachments selected in the sidebar", async () => navSelected(page, "Attachments"));
  },
});
