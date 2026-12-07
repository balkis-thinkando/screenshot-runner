// Lesson:  AUC-1401 - Create a new space in Confluence
//          https://community.atlassian.com/learning/lesson/how-to-create-a-new-space-in-confluence
// Image:   #1, the "Create new space" dialog, step 1 of 2, filled in: Name this space "Human Recourse", Choose an
//          icon, Choose a purpose (Collaboration, Knowledge base, Custom), Select permissions, Customize space key
//          "HR1", Next; dialog outlined with a marker on each part
//          (the recipe outlines the form; the markers are not drawn)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/k1hoj8j243c25612gxoq1ur7w82wc5lk.png
// Recipe:  public.screenshot_recipes where asset_id = 'k1hoj8j243c25612gxoq1ur7w82wc5lk'
// Opens the space directory, opens the create space dialog from its "Create space" button, types the lesson's name,
// opens "Customize space key" and types the key. The dialog's create button is never clicked, so no space is made.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas } from "../lib/b3-conf";
import { openWikiPath } from "../lib/b4-cspace";

const dialog = (page: Page) => page.getByRole("dialog").filter({ hasText: /Create (a )?new space/ }).last();
const nameBox = (page: Page) => dialog(page).getByRole("textbox", { name: /name/i }).first();
const keyBox = (page: Page) => dialog(page).getByRole("textbox", { name: /Space key/i }).first();

runRecipe({
  file: "AUC-1401-1",
  assetId: "k1hoj8j243c25612gxoq1ur7w82wc5lk",
  title: "AUC-1401 #1 - Create new space dialog",
  product: "confluence",

  async navigate(page, s) {
    const open = page.getByRole("button", { name: /^Create( a)? space$/i }).first();
    await openWikiPath(page, s, "/spaces", open, "the space directory");
    await open.click();
    await dialog(page).waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1_500);
    await nameBox(page).fill("Human Recourse");
    const custom = dialog(page).getByRole("button", { name: /Customize space key/ }).first();
    if ((await custom.getAttribute("aria-expanded").catch(() => null)) !== "true") await custom.click().catch(() => {});
    await keyBox(page).waitFor({ timeout: 10_000 }).catch(() => {});
    if (await keyBox(page).isVisible().catch(() => false)) await keyBox(page).fill("HR1");
    await page.waitForTimeout(1_500);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await anonymize(page, "ER", FAKE_PEOPLE);
    // The space directory behind the dialog lists space owners by name: hide it (the lesson shows only a backdrop)
    await page.evaluate(() => {
      const m = document.querySelector<HTMLElement>("#AkMainContent");
      if (m) m.style.visibility = "hidden";
    });
    // The lesson outlines the form half of the dialog and marks each field
    const form = [dialog(page).getByRole("heading", { name: /Create (a )?new space/ }).first(), keyBox(page), dialog(page).getByRole("button", { name: /^(Next|Create space)$/ }).first()];
    const shown = [];
    for (const f of form) if (await f.isVisible().catch(() => false)) shown.push(f);
    await dimAreas(page, [shown]);
    await page.mouse.move(1279, 799);
  },

  // The suggested space icon is random
  mask: (page) => [dialog(page).getByRole("button", { name: /Change space icon/ })],

  async checks(page, c) {
    const text = async () => (await dialog(page).innerText().catch(() => "")).replace(/[ \t]+/g, " ");

    await c.check("Name field with the typed name", async () => {
      const v = await nameBox(page).inputValue().catch(() => "");
      const label = (await text()).match(/^(Name this space|Icon and name)\s*\*?$/m)?.[1];
      return { pass: v === "Human Recourse" && label === "Name this space", detail: `Label: ${label ?? "not found"}; value typed: ${v === "Human Recourse"}` };
    });

    await c.check("Choose an icon row with See more", async () => {
      const t = await text();
      const ok = /Choose an icon/.test(t) && /See more/.test(t);
      const change = await dialog(page).getByRole("button", { name: /Change space icon/ }).isVisible().catch(() => false);
      return { pass: ok, detail: ok ? "Present" : `No 'Choose an icon' row${change ? " (the icon is now a button inside the name field: Change space icon)" : ""}` };
    });

    await c.check("Choose a purpose: Collaboration, Knowledge base, Custom", async () => {
      const t = await text();
      const missing = ["Choose a purpose", "Collaboration", "Knowledge base", "Custom"].filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });

    await c.check("Select permissions drop-down (Default permissions)", async () => {
      const t = await text();
      const ok = /Select permissions/.test(t);
      return { pass: ok, detail: ok ? "Present" : `No 'Select permissions'${/Space access/.test(t) ? "; now 'Space access' with 'Default: Use the access settings recommended by your admin'" : ""}` };
    });

    await c.check("Customize space key with the typed key", async () => {
      const v = await keyBox(page).inputValue().catch(() => null);
      return { pass: v === "HR1", detail: v === null ? "No space key field after opening Customize space key" : `Key typed: ${v === "HR1"}` };
    });

    await c.check("Step 1 of 2 with a Next button", async () => {
      const next = await dialog(page).getByRole("button", { name: "Next", exact: true }).isVisible().catch(() => false);
      const step = /Step 1 of 2/.test(await text());
      const create = await dialog(page).getByRole("button", { name: "Create space" }).isVisible().catch(() => false);
      return { pass: next && step, detail: `Next: ${next}; Step 1 of 2: ${step}${create ? "; the dialog now has one step ending with 'Create space'" : ""}` };
    });
  },
});
