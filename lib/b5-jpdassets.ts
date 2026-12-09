import { Locator, Page } from "@playwright/test";
import { Checks } from "./recipe";
import { Settings } from "./supabase";
import { fakeSiteUsers, hideTip, openAndWait, settle, setTexts } from "./b3-jsm";
import { fakeFieldPeople } from "./b2-jira";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, fakeSignedInUser, renameOrg } from "./tweaks";
import { assetsTweaks, moreTime } from "./b4-assets";

// Helpers for the batch 5 Jira Product Discovery and Assets recipes (group jpdassets, Dec 2026).
//
// Jira Product Discovery (JPD): the test account is not a JPD creator on learning-vkpy (sidebar "Join your team";
// no Create, Edit or view-admin permission in the JPD spaces, checked by REST 8 Dec 2026). Each JPD space (CX, MOB,
// MPLAT) has only the "All Ideas" list view with the fields Summary, Comments, Insights and Labels, and no idea has
// insights. MOB (Mobile Application) holds the lessons' sample ideas (New rewards program = MOB-5, linked to delivery
// work item MOBL-10).
// Assets: test data from 8 Dec 2026 in schema "Test imports (test)" (TIMP, id 39): dashboard "Employee laptops (test)",
// CSV import "User import" (never run) and the global automation flow on new People objects.
// Nothing here clicks Save, Create, Import data, Delete or a flow toggle.

/** JPD space with the lessons' sample ideas. */
export const JPD = { key: "MOB", name: "Mobile Application", allIdeas: "/jira/polaris/projects/MOB/ideas", idea: "MOB-5", ideaName: "New rewards program" };
/** Delivery work item linked to MOB-5 (Mobile Dev space). */
export const DELIVERY_ITEM = "MOBL-10";

/** Assets test data (batch 5 test data log). */
export const TIMP = {
  schemaId: 39,
  dashboard: "/jira/assets/dashboards/7d798ecf-120a-42a6-a839-f8be7d3eb4fa",
  dashboardName: "Employee laptops (test)",
  importTab: "/jira/assets/configure/object-schema/39?tab=import",
  rule: { id: "01a25518-4f95-711c-985a-e326f10e05bd", name: "Create Onboarding work item on new Employee (test)" },
};

/** Closes feature tours and welcome dialogs (several can follow each other) with Escape; nothing is saved. */
export async function closeDialogs(page: Page, keep?: Locator) {
  for (let i = 0; i < 4; i++) {
    const open = page.locator('[role="dialog"]:visible');
    if (!(await open.count().catch(() => 0))) break;
    if (keep && (await keep.isVisible().catch(() => false))) break;
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1_200);
  }
}

/** Opens a JPD page, waits for `ready`, then closes the "Welcome to Jira Product Discovery Premium" dialog. */
export async function openJpd(page: Page, s: Settings, path: string, ready: (p: Page) => Locator) {
  await openAndWait(page, s, path, ready, 120_000);
  await page.waitForTimeout(2_000);
  await closeDialogs(page);
  await settle(page, 1_000);
}

/** The JPD view's main area (title, toolbar, list). */
export const jpdMain = (page: Page) => page.locator("main, [role=main]").first();

/** Toolbar button of the JPD view (Filter, Sort, Fields, Group by, Create). */
export const viewButton = (page: Page, name: string | RegExp) => jpdMain(page).getByRole("button", { name }).first();

/**
 * The JPD and work item tweaks: org, people, the "Your team is using Jira Product Discovery" promo, the JQL filter tip.
 * fakeFieldPeople() runs before fakeProfileNames() so field help buttons ("More information about Team (Jira Align)")
 * are never taken for people.
 */
export async function jpdTweaks(page: Page, s: Settings, me = FAKE_PEOPLE[5]) {
  // Field labels of a work item (e.g. Story Points) can be taken for people by the name swaps: keep them as they are
  await page.evaluate(() => document.querySelectorAll<HTMLElement>('[data-testid*="field-heading"], [data-testid*="field-heading"] *').forEach((e) => { if (!e.children.length) e.dataset.screenshotLabel = e.textContent ?? ""; }));
  await renameOrg(page, s.test_org, s.display_org_name);
  await fakeSignedInUser(page, me);
  const others = FAKE_PEOPLE.filter((n) => n !== me);
  await fakeFieldPeople(page, others);
  await fakeSiteUsers(page, others);
  await fakeProfileNames(page, others);
  await anonymize(page, me.split(" ").map((w) => w[0]).join(""), FAKE_PEOPLE);
  await hideTip(page, "Your team is using", 140);
  await page.evaluate(() => document.querySelectorAll<HTMLElement>("[data-screenshot-label]").forEach((e) => { if (e.textContent !== e.dataset.screenshotLabel) e.textContent = e.dataset.screenshotLabel ?? ""; }));
  await page.evaluate(() => {
    // Tip bubble in the Filters panel ("Use JQL to filter ideas ... Okay"), display only
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
      const t = el.innerText?.trim() ?? "";
      if (t.startsWith("Use JQL to filter ideas") && el.getBoundingClientRect().height < 200) {
        let box = el;
        while (box.parentElement && (box.parentElement.innerText ?? "").trim().startsWith("Use JQL to filter ideas") && box.parentElement.getBoundingClientRect().height < 200) box = box.parentElement;
        box.style.display = "none";
        return;
      }
    }
  });
}

/** Assets tweaks plus the lesson names without the test-data suffix " (test)" (display only). */
export async function assetsTweaksB5(page: Page, s: Settings) {
  await assetsTweaks(page, s);
  await setTexts(page.locator("body"), " (test)", "");
}

/** Opens the TIMP schema's Import tab and expands the "User import" mapping (Edit mapping only shows it). */
export async function openUserImport(page: Page, s: Settings) {
  moreTime();
  await openAndWait(page, s, TIMP.importTab, (p) => p.getByText("User import", { exact: true }), 240_000);
  const toggle = page.getByRole("button", { name: /^Edit mapping/ }).first();
  await toggle.waitFor({ timeout: 30_000 });
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await page.getByText("Define the object types that will map your data").first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1_500);
}

/** The row of one object type mapping (User or BusinessArea) in the expanded import. */
export const mappingRow = (page: Page, objectType: string) =>
  page.locator(`xpath=//*[normalize-space(text())='${objectType}']/ancestor::*[.//button[@aria-label='Edit attributes mapping for ${objectType}']][1]`).first();

/** The "..." menu button of a mapping row (an icon button with no name). */
export const mappingMoreButton = (page: Page, objectType: string) =>
  mappingRow(page, objectType).getByRole("button").filter({ hasNotText: /\w/ }).first();

/** One check: a visible control (button, link, tab) named `label`; `why` explains a known reason when missing. */
export async function checkVisible(c: Checks, name: string, l: Locator, why = "") {
  await c.check(name, async () => {
    const v = await l.first().isVisible().catch(() => false);
    return { pass: v, detail: v ? "Present" : `Missing${why ? `: ${why}` : ""}` };
  });
}

/** Visible button names in scope (icon buttons by aria-label), without email addresses. */
export async function buttonNames(scope: Locator) {
  return (await scope.getByRole("button").evaluateAll((els) =>
    els
      .filter((e) => e.getBoundingClientRect().width > 0)
      .map((e) => (e.getAttribute("aria-label") || (e as HTMLElement).innerText || "").trim().replace(/\s+/g, " "))
      .filter((t) => t && !t.includes("@")),
  ));
}

/** Text of the given element, emails removed. */
export async function safeText(l: Locator) {
  const t = (await l.first().innerText({ timeout: 5_000 }).catch(() => "")) ?? "";
  return t.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "<email>");
}

export const JPD_NOT_CREATOR = "the test account is a JPD contributor, not a creator (no Create/Edit permission in MOB)";
