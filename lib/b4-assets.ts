import { Locator, Page, test } from "@playwright/test";
import { Settings } from "./supabase";
import { hideAssetsBanners, jsmTweaks, LESSON_PERSON, settle } from "./b3-jsm";
import { FAKE_PEOPLE } from "./tweaks";

// Helpers for the batch 4 Assets recipes (AUC-3530, AUC-993, AUC-994, AUC-996). Test site stand-ins (Dec 2026): the
// system schemas Hardware assets (A_HA, id 6) and People (A_PEOP, id 1) on learning-cuoe instead of the lessons' IT Employee Assets,
// People and Application Portfolio schemas. Nothing here clicks Save, Create, Add, Import or Delete.

/** Gives the test more time: Assets and admin pages can take minutes to load on the busy test site (Dec 2026). */
export function moreTime(ms = 540_000) {
  const info = test.info();
  if (info.timeout && info.timeout < ms) info.setTimeout(ms);
}

/** Hardware assets object types: Laptop (8 laptops on learning-cuoe) and the root Hardware type. */
export const LAPTOP_TYPE = 43;
/** People schema object types. */
export const PEOPLE_TYPE = 10;
/** The lessons' laptop: MacBook Air M2 (learning-cuoe, 9 Dec 2026), with object references Manufacturer and Vendor (Apple) and Primary user (a person). */
export const LAPTOP_OBJECT = { id: 27, key: "A_HA-27", name: "MacBook Air M2" };

/**
 * Replaces the names of the Assets People objects (named after site accounts) with fake names everywhere on the
 * page: the first one becomes the lessons' "Ellie Singh". Display only; the names are read from the Assets API in the
 * page and never printed.
 */
export async function fakePersonObjects(page: Page, people = [LESSON_PERSON, ...FAKE_PEOPLE]) {
  await page.evaluate(async (people) => {
    const json = (u: string, body?: unknown) =>
      fetch(u, { method: body ? "POST" : "GET", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20_000) })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    const ws = await json("/rest/servicedeskapi/assets/workspace");
    const id = ws?.values?.[0]?.workspaceId;
    if (!id) return;
    const res = await json(`/gateway/api/jsm/assets/workspace/${id}/v1/object/aql?maxResults=200&includeAttributes=false`, { qlQuery: "objectSchemaId = 1" });
    const names: string[] = Array.from(new Set(((res?.values ?? []) as { label?: string }[]).map((o) => o.label ?? "").filter((n) => /\S\s+\S/.test(n) && !people.includes(n))));
    if (!names.length) return;
    const map = new Map(names.map((n, i) => [n, people[i % people.length]]));
    const ordered = [...names].sort((a, b) => b.length - a.length);
    const swap = (v: string) => {
      for (const n of ordered) if (v.includes(n)) v = v.split(n).join(map.get(n)!);
      return v;
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue) n.nodeValue = swap(n.nodeValue);
    document.querySelectorAll("[aria-label],[title],img[alt]").forEach((el) => {
      for (const a of ["aria-label", "title", "alt"]) {
        const v = el.getAttribute(a);
        if (v) el.setAttribute(a, swap(v));
      }
    });
    // Graph labels drawn in SVG text
    document.querySelectorAll("svg text, svg tspan").forEach((t) => { if (t.textContent) t.textContent = swap(t.textContent); });
  }, people);
}

/** The usual Assets tweaks: sidebar banners, org name, signed-in user, site people, People objects. */
export async function assetsTweaks(page: Page, s: Settings) {
  await hideAssetsBanners(page);
  await jsmTweaks(page, s);
  await fakePersonObjects(page);
}

/** The object list's Filter popup (Basic / Advanced AQL). */
export const filterPopup = (page: Page) =>
  page.getByRole("tab", { name: "Advanced AQL" }).first().locator("xpath=ancestor::*[.//button[normalize-space()='Update filter']][1]");

/** Opens the object list's Filter popup on the Advanced AQL tab and types the query (never runs it: no Update filter, no Enter). */
export async function typeAql(page: Page, query: string) {
  await page.getByRole("button", { name: /^Filter/ }).first().click();
  await page.getByRole("tab", { name: "Advanced AQL" }).first().waitFor({ timeout: 30_000 });
  await page.getByRole("tab", { name: "Advanced AQL" }).first().click();
  const input = aqlInput(page);
  await input.waitFor({ timeout: 15_000 });
  await input.click();
  await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
  await page.keyboard.type(query, { delay: 20 });
  await page.waitForTimeout(2_500);
  await page.mouse.move(1279, 799);
}

/** The AQL input of the Filter popup (a text box or a code editor). */
export const aqlInput = (page: Page): Locator =>
  filterPopup(page).locator("textarea, input[type=text], [contenteditable=true], [role=textbox]").first();

/** Value of the AQL input. */
export async function aqlText(page: Page) {
  return aqlInput(page).evaluate((el) => ((el as HTMLInputElement).value ?? el.textContent ?? "").trim()).catch(() => "");
}

/** Visible text of the element, or "". */
export const textIn = async (l: Locator) => ((await l.first().innerText({ timeout: 5_000 }).catch(() => "")) ?? "").trim();

export { settle };
