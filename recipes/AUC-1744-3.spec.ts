// Lesson:  AUC-1744 - Grant and remove access to Confluence spaces
//          https://community.atlassian.com/learning/lesson/grant-and-remove-access-to-confluence-spaces
// Image:   #3, section "Page restrictions work differently from space permissions" (the Inspect permissions dialog
//          for a user who is denied: red message "can't view because they're denied permissions on 1 level", levels
//          Confluence Allowed, space Allowed, page Denied; outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/4g6r7e54e7bxa62ef8g8eg404bhd3qoq.png
// Recipe:  public.screenshot_recipes where asset_id = '4g6r7e54e7bxa62ef8g8eg404bhd3qoq'
// Opens "Restricted budget notes (test)" in SyncUp (view and edit restricted to the test account, batch 5 test data,
// 8 Dec 2026), then Share > More actions > Inspect permissions, types "a" in User's name and picks the first person
// suggested who is denied (a lookup; nothing is changed, OK is not clicked). That person is shown as a fake name.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { FAKE_PEOPLE } from "../lib/tweaks";
import { dimAreas } from "../lib/b3-conf";
import { B5, confPeopleTweaks, ME, openB5Page } from "../lib/b5-conf";

const dialog = (page: Page) => page.getByRole("dialog", { name: "Inspect permissions" });
const userBox = (page: Page) => dialog(page).getByRole("combobox", { name: /User.s name/ });
const denied = (page: Page) => dialog(page).getByText(/can.t view because/).first();
const CHECKED = FAKE_PEOPLE[0];

/** Picks suggested people one by one until the dialog says the person is denied (the test account is allowed). */
async function pickDeniedUser(page: Page) {
  for (let i = 0; i < 3; i++) {
    await userBox(page).click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("a", { delay: 100 });
    const options = page.getByRole("option");
    await options.first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1_500);
    if ((await options.count()) <= i) break;
    await options.nth(i).click();
    if (await denied(page).waitFor({ timeout: 20_000 }).then(() => true, () => false)) return;
  }
  throw new Error("No suggested person is denied on the restricted page");
}

/** Replaces the checked person's name (input, message, contacts) with a fake name, display only. */
async function fakeCheckedUser(page: Page) {
  await dialog(page).evaluate((d, fake) => {
    const input = d.querySelector<HTMLInputElement>('input[role="combobox"], input');
    const real = (d.querySelector<HTMLElement>("[class*='singleValue'], [class*='single-value']")?.innerText || input?.value || "").trim();
    const msg = Array.from(d.querySelectorAll<HTMLElement>("*")).find((e) => e.children.length <= 3 && /can.t view because/.test(e.innerText));
    const name = real || (msg?.innerText.split(/ can.t view/)[0].trim() ?? "");
    if (!name) return;
    const walker = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue?.includes(name)) n.nodeValue = n.nodeValue.replaceAll(name, fake);
    d.querySelectorAll("[aria-label],[title],img[alt]").forEach((el) => {
      for (const a of ["aria-label", "title", "alt"]) {
        const v = el.getAttribute(a);
        if (v?.includes(name)) el.setAttribute(a, v.replaceAll(name, fake));
      }
    });
    if (input && input.value.includes(name)) input.value = input.value.replaceAll(name, fake);
  }, CHECKED);
}

runRecipe({
  file: "AUC-1744-3",
  assetId: "4g6r7e54e7bxa62ef8g8eg404bhd3qoq",
  title: "AUC-1744 #3 - Inspect permissions for a denied user",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.restricted);
    await page.getByRole("button", { name: /^Share/ }).first().click();
    const share = page.getByRole("dialog", { name: "Share" });
    await share.waitFor({ timeout: 30_000 });
    await share.getByRole("button", { name: "More actions" }).click();
    await page.getByRole("menuitem", { name: /Inspect permissions/ }).click();
    await userBox(page).waitFor({ timeout: 30_000 });
    await pickDeniedUser(page);
    // Leave the name box so its text is not shown selected
    await dialog(page).getByRole("heading", { name: "Inspect permissions" }).click();
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await fakeCheckedUser(page);
    await confPeopleTweaks(page, s);
    await dimAreas(page, [dialog(page)]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("Fields User's name and Permission (Can view)", async () => {
      const perm = (await dialog(page).getByRole("combobox", { name: "Permission" }).locator("xpath=ancestor::*[3]").innerText().catch(() => "")).replace(/\s+/g, " ");
      return { pass: /Can view/.test(perm), detail: `Permission: ${/Can view/.test(perm) ? "Can view" : perm.slice(0, 40)}` };
    });

    await c.check("Red message: can't view because they're denied permissions on 1 level", async () => {
      const t = (await denied(page).innerText().catch(() => "")).replace(CHECKED, "<user>").replace(/\s+/g, " ").trim();
      return { pass: /denied permissions on 1 level/.test(t), detail: t || "No denial message" };
    });

    await c.check("Columns: Can view, All levels, Contacts", async () => {
      const t = (await dialog(page).innerText()).replace(/\s+/g, " ");
      const ok = /Can view/.test(t) && /All levels/.test(t) && /Contacts/.test(t);
      return { pass: ok, detail: `All levels: ${/All levels/.test(t)}; Contacts: ${/Contacts/.test(t)}` };
    });

    await c.check("Levels: Allowed Confluence, Allowed space, Denied page", async () => {
      const t = (await dialog(page).innerText()).replace(/\s+/g, " ");
      const conf = /Allowed Confluence/.test(t);
      const space = /Allowed M0080 - SyncUp|Allowed Apex|Allowed [^ ]/.test(t.split("Allowed Confluence")[1] ?? "");
      const pageDenied = new RegExp(`Denied ${B5.restricted.title.replace(/[()]/g, "\\$&")}`).test(t);
      return { pass: conf && space && pageDenied, detail: `Confluence allowed: ${conf}; space allowed: ${space}; page denied: ${pageDenied}` };
    });

    await c.check("Show all levels toggle on, Help link and OK button", async () => {
      const t = (await dialog(page).innerText()).replace(/\s+/g, " ");
      const ok = await dialog(page).getByRole("button", { name: "OK" }).isVisible().catch(() => false);
      return { pass: /Show all levels/.test(t) && /Help/.test(t) && ok, detail: `Show all levels: ${/Show all levels/.test(t)}; Help: ${/Help/.test(t)}; OK: ${ok}` };
    });

    await c.check("No real name left on the checked user", async () => {
      const v = await userBox(page).inputValue().catch(() => "");
      return { pass: !v || v === CHECKED, detail: v ? (v === CHECKED ? "Fake name" : "Input still shows another name") : "Name shown outside the input" };
    });
  },
});
