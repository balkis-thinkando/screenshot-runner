// Lesson:  AUC-409 - Collaborate in Confluence
//          https://community.atlassian.com/learning/lesson/collaborate-in-confluence
// Image:   #1, the page Share dialog with one person added, "Can edit", Notify them checked, a message typed
//          ("Hi. Can you please review this page before our meeting tomorrow?", 64 of 500 characters), suggestion
//          chips, Copy link; dialog outlined
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT1TPKV.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT1TPKV'
// Opens the SyncUp "Engineering onboarding guide" (the lesson uses a NebulaSoft handbook page), opens Share, adds
// a suggested person (not the signed-in account) to the field and types the lesson's message. Share is never
// clicked, so nothing is sent. People's names are fake names.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, fakePeopleLinks, PAGE, shareButton } from "../lib/b3-conf";
import { fakeByline, hideBackToTop, hideTooltips } from "../lib/b2-editor";
import { hideSideButtons, openPageOf } from "../lib/b4-cspace";

const MESSAGE = "Hi. Can you please review this page before our meeting tomorrow?";
const dialog = (page: Page) => page.getByRole("dialog").filter({ hasText: /Copy link/ }).last();
const message = (page: Page) => dialog(page).locator("textarea").first();

/** Replaces people's names in the Share dialog (the added person, suggestion chips) with fake names. The dialog
 *  has no "General access" section once a person is added, so fakeShareNames() (lib/b3-conf.ts) does not apply. */
async function fakeDialogNames(page: Page, people: string[]) {
  await dialog(page).evaluate((dlg, people) => {
    const keep = /^(Share|Copy link|Slack|Public link|Can edit|Can view|Notify them|Open|Restricted|More actions|Close)$/;
    const map = new Map<string, string>();
    const walker = document.createTreeWalker(dlg, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const v = n.nodeValue?.trim() ?? "";
      const person = /^[A-Z][\w'.-]+( [A-Z][\w'.-]+)+( \(.*\))?$/.test(v) && !/Confluence|Jira|Rovo/.test(v);
      const botAccount = /^[\w.-]+-bot$/.test(v); // e.g. a provisioning bot suggested as a chip
      if (!v || keep.test(v) || !(person || botAccount)) continue;
      if (!map.has(v)) map.set(v, people[map.size % people.length]);
      n.nodeValue = n.nodeValue!.replace(v, map.get(v)!);
    }
    dlg.querySelectorAll("[aria-label],[title],img[alt]").forEach((el) => {
      for (const a of ["aria-label", "title", "alt"]) {
        let v = el.getAttribute(a);
        if (!v) continue;
        for (const [real, f] of map) v = v.replaceAll(real, f);
        el.setAttribute(a, v);
      }
    });
  }, people);
}

runRecipe({
  file: "AUC-409-1",
  assetId: "AT1TPKV",
  title: "AUC-409 #1 - Share dialog with a message",
  product: "confluence",

  async navigate(page, s) {
    await openPageOf(page, s, PAGE);
    await shareButton(page).click();
    await dialog(page).waitFor({ timeout: 20_000 });
    await page.waitForTimeout(2_000);
    // A suggestion chip ("+ name") that is not the signed-in account; marked, never printed
    await page.evaluate(async () => {
      const me = await fetch("/gateway/api/me").then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const dlgs = Array.from(document.querySelectorAll('[role="dialog"]')).filter((d) => (d as HTMLElement).innerText.includes("Copy link"));
      const dlg = dlgs[dlgs.length - 1];
      const chips = Array.from(dlg?.querySelectorAll<HTMLElement>("button") ?? []).filter((b) => {
        const t = b.innerText.trim();
        return /^[A-Z][\w'.-]+( [A-Z][\w'.-]+)+$/.test(t) && t !== me?.name && !/^(Copy link|Public link|Can edit|Can view)$/.test(t);
      });
      chips[0]?.setAttribute("data-screenshot-area", "share-chip");
    });
    const chip = page.locator('[data-screenshot-area="share-chip"]');
    if (await chip.count()) {
      await chip.click();
      await page.waitForTimeout(1_500);
    }
    await message(page).waitFor({ timeout: 10_000 }).catch(() => {});
    if (await message(page).isVisible().catch(() => false)) await message(page).fill(MESSAGE);
    await page.waitForTimeout(800);
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakeByline(page, FAKE_PEOPLE[0]);
    await fakePeopleLinks(page);
    await fakeDialogNames(page, ["Andrea Wilson", "Jennifer Evans", "Phil Mabrey", "Orion Beck", "Priya Shah"]);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideBackToTop(page);
    await hideTooltips(page);
    await hideSideButtons(page);
    await dimAreas(page, [dialog(page)]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    const text = async () => (await dialog(page).innerText().catch(() => "")).replace(/[ \t]+/g, " ");

    await c.check("A person added to the field (chip with a remove button)", async () => {
      const n = await dialog(page).getByRole("button", { name: /^(Remove|Clear)/ }).count();
      return { pass: n > 0, detail: n ? `${n} person chip(s)` : "No person in the field (test data: no suggestion chip to add)" };
    });

    await c.check("Permission drop-down (Can edit) and Share button", async () => {
      const t = await text();
      const perm = /Can edit|Can view/.test(t);
      const share = await dialog(page).getByRole("button", { name: "Share", exact: true }).isVisible().catch(() => false);
      return { pass: perm && share, detail: `Permission drop-down: ${perm}; Share button: ${share}` };
    });

    await c.check("Notify them checkbox, checked", async () => {
      const cb = dialog(page).getByRole("checkbox", { name: /Notify/ }).first();
      const on = (await cb.count()) ? await cb.isChecked() : null;
      return { pass: on === true, detail: on === null ? "No Notify them checkbox" : `Checked: ${on}` };
    });

    await c.check("Message box with a character count (64 of 500 characters)", async () => {
      const v = await message(page).inputValue().catch(() => null);
      const count = (await text()).match(/\d+ of \d+ characters/)?.[0];
      return { pass: v === MESSAGE && count === "64 of 500 characters", detail: `Message typed: ${v === MESSAGE}; counter: ${count ?? "none"}` };
    });

    await c.check("Copy link at the bottom", async () => {
      const v = await dialog(page).getByRole("button", { name: /Copy link/ }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
