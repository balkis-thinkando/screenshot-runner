// Lesson:  AUC-1401 - Create a new space in Confluence
//          https://community.atlassian.com/learning/lesson/how-to-create-a-new-space-in-confluence
// Image:   #2, Space settings > General > Features: the toggles list (Features: Blogs, Calendars; Content: Smart
//          Links, Live docs, Databases, Whiteboards, Folders; Sections: Shortcuts, Apps), outlined
//          https://dam-cdn.atl.orangelogic.com/AssetLink/ck8n18ij30vm5sn84btb3b8ag48k0331.png
// Recipe:  public.screenshot_recipes where asset_id = 'ck8n18ij30vm5sn84btb3b8ag48k0331'
// Opens the Features page of the SyncUp space settings (the lesson uses a Marketing space). No toggle is clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, SPACE } from "../lib/b3-conf";
import { allPresent, markCommonBox, navSelected, openSettingsPath } from "../lib/b4-cspace";

const main = (page: Page) => page.locator("#AkMainContent");
const toggles = (page: Page) => main(page).getByRole("checkbox");
const list = (page: Page) => page.locator('[data-screenshot-area="features-list"]');

runRecipe({
  file: "AUC-1401-2",
  assetId: "ck8n18ij30vm5sn84btb3b8ag48k0331",
  title: "AUC-1401 #2 - Space features toggles",
  product: "confluence",

  async navigate(page, s) {
    await openSettingsPath(page, s, `/spaces/${SPACE.key}/settings/editFeatures`, "Features", "General");
    await toggles(page).nth(3).waitFor({ timeout: 30_000 });
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await markCommonBox(page, [toggles(page).first(), toggles(page).last()], "features-list");
    await dimAreas(page, [list(page)]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    const names = async () =>
      (await toggles(page).evaluateAll((els) =>
        els.map((e) => {
          // The toggle's row text (its label)
          let el: HTMLElement | null = e as HTMLElement;
          while (el && !(el.innerText ?? "").trim()) el = el.parentElement;
          return (el?.innerText ?? "").replace(/\s+/g, " ").replace(/\s*NEW$/, "").trim();
        }),
      )).filter(Boolean);

    await c.check("Toggles: Blogs, Calendars, Smart Links, Live docs, Databases, Whiteboards, Folders, Shortcuts, Apps", async () =>
      allPresent(await names(), ["Blogs", "Calendars", "Smart Links", "Live docs", "Databases", "Whiteboards", "Folders", "Shortcuts", "Apps"], "Toggles"),
    );

    await c.check("Group headings: Features, Content, Sections", async () => {
      const missing = [];
      for (const g of ["Features", "Content", "Sections"]) if (!(await list(page).getByText(g, { exact: true }).first().isVisible().catch(() => false))) missing.push(g);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });

    await c.check("All features on (as in the lesson)", async () => {
      const all = await names();
      const states = await toggles(page).evaluateAll((els) => els.map((e) => (e as HTMLInputElement).checked));
      const off = all.filter((_, i) => !states[i]);
      return { pass: !off.length, detail: off.length ? `Off: ${off.join(", ")}` : "All on" };
    });

    await c.check("General > Features selected in the sidebar", async () => navSelected(page, "Features"));
  },
});
