// Lesson:  AUC-1797 - Configure Jira system fields
//          https://community.atlassian.com/learning/lesson/configure-jira-system-fields
// Image:   #1 (a service request with the "Resolved" transition dialog open and its Resolution dropdown expanded; the
//          dialog is outlined and an arrow points at the Resolution field)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q8O.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q8O'
// Opens ITS-6259 (an open IT Support incident whose Resolve transition has a screen with the Resolution field,
// found through the transitions REST API, Dec 2026), picks Resolve in the status menu and opens the Resolution
// dropdown. Read only: the recipe first confirms through the API that the transition has a screen (so choosing it
// only opens the dialog) and stops as blocked otherwise; Update is never clicked, nothing is picked in the dropdown.

import { Page } from "@playwright/test";
import { Blocked, runRecipe } from "../lib/recipe";
import { FAKE_PEOPLE, hideMessages, spotlight } from "../lib/tweaks";
import { fakeNamesIn } from "../lib/b3-jadmin";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { openSignedIn } from "../lib/jira";
import { checkLines, dialogWith, safeText, slow } from "../lib/b4-jadmin";

const KEY = "ITS-6259";
const TRANSITION = "Resolve";
const RESOLUTIONS = ["Done", "Won't Do", "Duplicate", "Cannot Reproduce", "Declined", "Known Error", "Hardware failure", "Software failure"];

const statusButton = (page: Page) => page.locator('[data-testid="issue-field-status.ui.status-view.status-button.status-button"], button[data-testid^="issue.fields.status.common.ui.status-lozenge."]').first();
const dialog = (page: Page) => page.locator('[data-testid="issue-transition.ui.issue-transition-modal"]:visible').or(dialogWith(page, /Resolution/)).first();
const resolutionList = (page: Page) => page.locator('[role="listbox"]:visible, [id$="-listbox"]:visible').last();

runRecipe({
  file: "AUC-1797-1",
  assetId: "AT14Q8O",
  title: "AUC-1797 #1 - Resolve dialog with Resolution list",
  product: "jira",

  async navigate(page, s) {
    slow();
    await openSignedIn(page, s, `/browse/${KEY}`);
    await statusButton(page).waitFor({ timeout: 300_000 });
    // Safety: the transition must open a screen; a transition without one would change the work item at once
    const t = await page.evaluate(async ([key, name]) => {
      const r = await fetch(`/rest/api/3/issue/${key}/transitions?expand=transitions.fields`).then((x) => x.json()).catch(() => null);
      const tr = (r?.transitions ?? []).find((x: { name: string }) => x.name === name);
      return tr ? { screen: !!tr.hasScreen, resolution: !!tr.fields?.resolution } : null;
    }, [KEY, TRANSITION] as const);
    if (!t) throw new Blocked(`Test data: ${KEY} has no '${TRANSITION}' transition now (status changed?)`);
    if (!t.screen || !t.resolution) throw new Blocked(`Test data: the '${TRANSITION}' transition of ${KEY} has no screen with Resolution; not clicked`);
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(2_000);
    await statusButton(page).click();
    const option = page.getByRole("option", { name: new RegExp(`^${TRANSITION}\\b`) }).or(page.getByRole("menuitem", { name: new RegExp(`^${TRANSITION}\\b`) })).first();
    await option.waitFor({ timeout: 20_000 });
    await option.click();
    await dialog(page).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    // Open the Resolution dropdown (no value is picked)
    // The Resolution select (react-select): clicking its input opens the list; nothing is picked
    await dialog(page).locator("#resolution-field").click();
    await resolutionList(page).waitFor({ timeout: 15_000 });
    await page.waitForTimeout(800);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    // The "Welcome to the new transition experience" tip next to the dialog (display only; Try now is not clicked)
    await hideMessages(page, ["Welcome to the new transition experience"]);
    await jiraPeopleTweaks(page, s);
    // People shown as plain text next to an avatar in the work item's side panel (e.g. related requests)
    await fakeNamesIn(page, page.locator('[data-testid="issue.views.issue-details.issue-layout.container-right"]'), FAKE_PEOPLE);
    await fakeLinkedPeople(page);
    await spotlight(page, dialog(page), { markers: false });
  },

  // The SLA and activity behind the dialog change over time
  mask: (page) => [page.getByText(/Time to (resolution|first response)/)],

  async checks(page, c) {
    await c.check("Transition dialog titled 'Resolved' with the required-fields note", async () => {
      const t = await safeText(dialog(page));
      const title = t.split("\n").map((l) => l.trim()).find((l) => /^Resolve/.test(l)) ?? "";
      const note = /Required fields are marked with an asterisk/.test(t);
      return { pass: title === "Resolved" && note, detail: `Title: "${title}"${title === TRANSITION ? " (the test site's transition is named Resolve)" : ""}; note: ${note}` };
    });

    await c.check("Resolution field with 'Resolutions definitions' link", async () => {
      const t = await safeText(dialog(page));
      const label = /\bResolution\b/.test(t);
      const link = /Resolutions? definitions/.test(t);
      return { pass: label && link, detail: `Resolution label: ${label}; definitions link: ${link}` };
    });

    await checkLines(c, `Resolution list: ${RESOLUTIONS.join(", ")}`, resolutionList(page), RESOLUTIONS);

    await c.check("Cancel and Update buttons", async () => {
      const cancel = await dialog(page).getByRole("button", { name: "Cancel", exact: true }).isVisible().catch(() => false);
      const update = await dialog(page).getByRole("button", { name: "Update", exact: true }).isVisible().catch(() => false);
      return { pass: cancel && update, detail: `Cancel: ${cancel}; Update: ${update}` };
    });
  },
});

/** Names in the side panel that are links (people links, or a link next to an avatar), which fakeNamesIn skips. Display only. */
async function fakeLinkedPeople(page: Page) {
  await page.evaluate((people) => {
    const panel = document.querySelector('[data-testid="issue.views.issue-details.issue-layout.container-right"]');
    if (!panel) return;
    const isName = (t: string) => /^[A-Z][a-z'-]+( [A-Z][a-z'-]+){1,2}$/.test(t) && !people.includes(t);
    const found = new Set<string>();
    const w = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = (n.nodeValue ?? "").trim();
      const a = n.parentElement?.closest("a");
      if (!isName(t) || !a || /\/browse\//.test(a.getAttribute("href") ?? "")) continue;
      const personLink = /people|user|profile/i.test(a.getAttribute("href") ?? "");
      let avatar = false;
      for (let p: Element | null = a, i = 0; p && i < 4; p = p.parentElement, i++) if (p.querySelector('img, [role="img"]:not(svg)')) avatar = true;
      if (personLink || avatar) found.add(t);
    }
    const map = new Map(Array.from(found).map((n, i) => [n, people[(i + 6) % people.length]]));
    const all = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = all.nextNode(); n; n = all.nextNode()) if (n.nodeValue) for (const [r, f] of map) n.nodeValue = n.nodeValue.split(r).join(f);
  }, FAKE_PEOPLE);
}
