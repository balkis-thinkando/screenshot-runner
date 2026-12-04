import { Locator, Page, test } from "@playwright/test";
import { Checks } from "./recipe";
import { Settings } from "./supabase";
import { hideTip, openAndWait, settle } from "./b3-jsm";
import { anonymize, fakeProfileNames, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "./tweaks";

// Helpers for the batch 4 Jira Service Management recipes (work categories, portal groups, knowledge base settings,
// virtual service agent, alert notifications, reports). Test site stand-ins (Dec 2026): the IT Support (ITS),
// IT Operations (ITO), Engineering Support (ENGS) and Human Resources (HR) service spaces. Nothing here clicks Save,
// Create, Add, Activate, Connect or Delete.

/** A service space settings page, e.g. settingsPath("ITS", "confluence-kb"). */
export const settingsPath = (key: string, sub: string) => `/jira/servicedesk/projects/${key}/settings/${sub}`;

/** Opens a page and waits for a heading with the given name. */
export async function openWithHeading(page: Page, s: Settings, path: string, heading: string | RegExp, timeout = 150_000) {
  await openAndWait(page, s, path, (p) => p.getByRole("heading", { name: heading }), timeout);
}

/** The fake email shown for the signed-in user (display only). */
export const fakeEmail = (name = FAKE_PEOPLE[5]) => `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`;

/**
 * Replaces the signed-in user's email address (text, inputs, labels) with a fake one. The address comes from
 * /gateway/api/me and is never printed.
 */
export async function fakeMyEmail(page: Page, fake = fakeEmail()) {
  await page.evaluate(async (fake) => {
    const me = await fetch("/gateway/api/me").then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const email: string | undefined = me?.email;
    if (!email) return;
    // Also the truncated form ("name@dom...") some fields show
    const swap = (v: string) => v.split(email).join(fake);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue?.includes("@")) n.nodeValue = swap(n.nodeValue);
    document.querySelectorAll("[aria-label],[title]").forEach((el) => {
      for (const a of ["aria-label", "title"]) {
        const v = el.getAttribute(a);
        if (v?.includes(email)) el.setAttribute(a, swap(v));
      }
    });
    document.querySelectorAll<HTMLInputElement>("input").forEach((i) => { if (i.value.includes(email)) i.value = swap(i.value); });
  }, fake);
}

/** Replaces any remaining email address in visible text with a fake one (display only; safety net). */
export async function fakeAllEmails(page: Page, fake = fakeEmail()) {
  await page.evaluate((fake) => {
    const re = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue && re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, fake);
  }, fake);
}

/**
 * One check that a switch (role switch or checkbox) with the label is shown, and reports its state. With `expectOn`,
 * the state must match the lesson's (a different state is site data, reported as such).
 */
export async function checkSwitch(c: Checks, name: string, scope: Page | Locator, label: string | RegExp, expectOn?: boolean) {
  await c.check(name, async () => {
    const sw = scope.getByRole("switch", { name: label }).or(scope.getByRole("checkbox", { name: label })).first();
    const v = await sw.isVisible().catch(() => false);
    const on = v ? await sw.isChecked().catch(() => null) : null;
    const stateOk = expectOn === undefined || on === expectOn;
    return { pass: v && stateOk, detail: !v ? "Missing" : `Present (${on ? "on" : "off"})${stateOk ? "" : `; test data: the lesson shows it ${expectOn ? "on" : "off"}`}` };
  });
}

/** Expands collapsed groups of the settings sidebar (display only), e.g. "Channels & self service". Only buttons in
 *  the left sidebar count, so a top bar button with the same name (Notifications) is never clicked. */
export async function expandSidebar(page: Page, groups: string[]) {
  for (const g of groups) {
    const handle = await page.evaluateHandle((g) => {
      return Array.from(document.querySelectorAll<HTMLElement>('button[aria-expanded="false"]')).find((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.left < 260 && r.top > 60 && (b.innerText || "").trim().startsWith(g);
      }) ?? null;
    }, g);
    const el = handle.asElement();
    if (el) {
      await el.click();
      await page.waitForTimeout(800);
    }
  }
  await page.mouse.move(1279, 799);
}

/** One check that the page shows no email address (privacy). */
export async function checkNoEmails(c: Checks, page: Page) {
  await c.check("No real email address shown", async () => {
    const t = await page.locator("body").innerText().catch(() => "");
    const found = (t.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) ?? []).filter((e) => !e.endsWith("@example.com"));
    return { pass: !found.length, detail: found.length ? `${found.length} address(es) still shown` : "None" };
  });
}

export { settle };

/** Personal settings > Alerts (alert notifications). */
export const ALERTS_PATH = "/jira/settings/personal/alert-notifications";

/** Alert notifications: the Contact methods block (heading, email row, Voice "Add phone number"). */
export const contactMethods = (page: Page) => [
  page.getByText("Contact methods", { exact: true }).first(),
  page.getByText(/^primary$/i).first().locator("xpath=ancestor::*[.//*[@aria-label or @role='button']][1]"),
  page.getByText("Add phone number").last(),
];

/** Alert notifications: the Mobile push block (title, text and QR code). */
export const mobilePush = (page: Page) => [
  page.getByText("Mobile push", { exact: true }).first(),
  page.getByText(/Scan the QR code/).first(),
  page.getByText(/Scan the QR code/).first().locator("xpath=following::*[self::img or local-name()='svg' or self::canvas][1]"),
];

export type Rect = { x: number; y: number; width: number; height: number };

/**
 * The box around several parts, measured on their text (not their possibly full-width block) or, for images and
 * elements without text, on the element. Parts that are not shown are skipped; null when none is.
 */
export async function areaRect(parts: Locator[]): Promise<Rect | null> {
  const rects: Rect[] = [];
  for (const l of parts) {
    const r = await l
      .first()
      .evaluate((el) => {
        const box = el.getBoundingClientRect();
        if (!box.width) return null;
        if (!(el as HTMLElement).innerText?.trim()) return { x: box.x, y: box.y, width: box.width, height: box.height };
        const range = document.createRange();
        range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        // A row with its own frame (e.g. the email row) keeps its frame
        const framed = getComputedStyle(el).borderStyle !== "none" || getComputedStyle(el).boxShadow !== "none";
        const use = framed ? box : t;
        return { x: use.x, y: use.y, width: use.width, height: use.height };
      }, undefined, { timeout: 5_000 })
      .catch(() => null);
    if (r) rects.push(r);
  }
  if (!rects.length) return null;
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return { x, y, width: Math.max(...rects.map((r) => r.x + r.width)) - x, height: Math.max(...rects.map((r) => r.y + r.height)) - y };
}

/**
 * Lesson-style outline of several areas (dims the rest, orange outline), like spotlightAreas() but from rects, all
 * widened to `minWidth` when given (the lesson's boxes are often the same width). With `markers`, an orange dot on
 * each box's right edge with a line running right.
 */
export async function outlineRects(page: Page, rects: (Rect | null)[], opts: { minWidth?: number; markers?: boolean; pad?: number } = {}) {
  const list = rects.filter((r): r is Rect => !!r).map((r) => ({ ...r, width: Math.max(r.width, opts.minWidth ?? 0) }));
  if (!list.length) return;
  await page.evaluate(
    ([rects, markers, pad]) => {
      const radius = 12;
      const boxes = rects.map((r) => ({ x: r.x - pad, y: r.y - pad, w: r.width + pad * 2, h: r.height + pad * 2 }));
      const round = (b: { x: number; y: number; w: number; h: number }) =>
        `M${b.x + radius},${b.y} h${b.w - 2 * radius} a${radius},${radius} 0 0 1 ${radius},${radius} v${b.h - 2 * radius} ` +
        `a${radius},${radius} 0 0 1 -${radius},${radius} h-${b.w - 2 * radius} a${radius},${radius} 0 0 1 -${radius},-${radius} ` +
        `v-${b.h - 2 * radius} a${radius},${radius} 0 0 1 ${radius},-${radius} Z`;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("data-screenshot-tweak", "spotlight");
      svg.setAttribute("style", "position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646");
      const dots = markers
        ? boxes.map((b) => {
            const y = b.y + Math.min(b.h / 2, 48);
            return `<line x1="${b.x + b.w}" y1="${y}" x2="${b.x + b.w + 150}" y2="${y}" stroke="#FCA700" stroke-width="3"/><circle cx="${b.x + b.w}" cy="${y}" r="6" fill="#FCA700" stroke="#fff" stroke-width="2"/>`;
          })
        : [];
      svg.innerHTML =
        `<path fill-rule="evenodd" fill="rgba(0,0,0,.5)" d="M0,0 H${innerWidth} V${innerHeight} H0 Z ${boxes.map(round).join(" ")}"/>` +
        boxes.map((b) => `<path d="${round(b)}" fill="none" stroke="#FCA700" stroke-width="3"/>`).join("") +
        dots.join("");
      document.body.appendChild(svg);
    },
    [list, !!opts.markers, opts.pad ?? 12] as const,
  );
}

/** Virtual service agent > AI answers: the "Atlassian Intelligence answers" switch (missing when no KB is linked). */
export const aiAnswersSwitch = (page: Page) =>
  page.getByRole("switch", { name: /Atlassian Intelligence answers/ }).or(page.getByRole("checkbox", { name: /Atlassian Intelligence answers/ })).first();

/** Opens ITS space settings > Virtual service agent > AI answers (the switch page, or the "link a knowledge base" page). */
export async function openAiAnswers(page: Page, s: Settings, key = "ITS") {
  await openAndWait(page, s, settingsPath(key, "virtual-agent/ai-answers"), (p) =>
    p.getByRole("heading", { name: /Atlassian Intelligence answers|AI answers/ }).or(p.getByText(/Link knowledge base spaces/)),
  );
}

/** Opens a service space's Knowledge base settings (External tab). */
export async function openKbSettings(page: Page, s: Settings, key = "ITS") {
  await openAndWait(page, s, settingsPath(key, "confluence-kb"), (p) => p.getByRole("heading", { name: "Knowledge base" }));
  await expandSidebar(page, ["Channels & self service"]);
  // The "Keep knowledge private to your team" promo can open late: close it like other feature tours (Escape)
  const promo = page.getByRole("dialog").filter({ hasText: "Keep knowledge private" }).first();
  await promo.waitFor({ timeout: 6_000 }).catch(() => {});
  await settle(page, 500);
}

/** Knowledge base settings: the linked spaces table (missing when none is linked). */
export const kbTable = (page: Page) => page.locator("table, [role=table], [role=grid]").filter({ hasText: "Who can view" }).first();

/** One check that a knowledge space is linked (a row in the Who can view / Who can edit table). */
export async function checkKbLinked(c: Checks, page: Page, name = "A linked knowledge base space (Who can view / Who can edit table)") {
  await c.check(name, async () => {
    const v = await kbTable(page).isVisible().catch(() => false);
    const count = await page.getByRole("tab", { name: /External/ }).first().innerText().catch(() => "");
    return { pass: v, detail: v ? "Present" : `Test data: no Confluence space linked to the service space (External tab: ${count.replace(/\s+/g, " ").trim() || "missing"})` };
  });
}

/** ITS report pages (Dec 2026). */
export const REPORTS = {
  createdVsResolved: "/jira/servicedesk/projects/ITS/reports/custom/1",
  requestsResolved: "/jira/servicedesk/projects/ITS/reports/kb-requests-resolved",
  requestsDeflected: "/jira/servicedesk/projects/ITS/reports/kb-requests-deflected",
};

/** Opens a report and waits for its chart (svg) to draw. */
export async function openReport(page: Page, s: Settings, path: string, heading: string) {
  await openAndWait(page, s, path, (p) => p.getByRole("heading", { name: heading }));
  await chart(page).waitFor({ timeout: 30_000 }).catch(() => {});
  await settle(page);
}

/** The report's line chart: the svg that holds the axis and lines (recharts, Dec 2026). */
export const chart = (page: Page) => page.locator("svg.recharts-surface, svg:has(.recharts-line), svg:has(path):has(text)").first();

/** Masks for report shots: the totals, chart and date table change every day. */
export const reportMask = (page: Page) => [chart(page), page.locator("table")];

/** Checks shared by the report shots. */
export async function reportChecks(c: Checks, page: Page, heading: string, totals: string[], cols: string[]) {
  await c.check(`Breadcrumbs Spaces / IT Support / Reports and heading '${heading}'`, async () => {
    const h = await page.getByRole("heading", { name: heading }).first().isVisible().catch(() => false);
    const t = await page.locator("body").innerText().catch(() => "");
    return { pass: h && t.includes("Reports"), detail: `Heading: ${h}; breadcrumbs: ${t.includes("Reports")}` };
  });
  await c.check("'Show' period picker (Past 7 days)", async () => {
    const t = await page.locator("body").innerText().catch(() => "");
    return { pass: t.includes("Show") && /Past 7 days/.test(t), detail: /Past 7 days/.test(t) ? "Present" : "Missing or another period" };
  });
  await c.check(`Totals: ${totals.join(", ")}`, async () => {
    const t = await page.locator("body").innerText().catch(() => "");
    const missing = totals.filter((x) => !t.includes(x));
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
  });
  await c.check("Line chart drawn", async () => {
    const box = await chart(page).boundingBox().catch(() => null);
    const n = await chart(page).locator("path, circle, line").count().catch(() => 0);
    return { pass: !!box && box.width > 400 && n > 3, detail: box ? `Chart ${Math.round(box.width)}px wide, ${n} marks` : "No chart" };
  });
  await c.check(`Table columns: ${cols.join(", ")}`, async () => {
    const t = await page.locator("body").innerText().catch(() => "");
    const missing = cols.filter((x) => !t.includes(x));
    return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
  });
}

/**
 * Hides an onboarding tour (spotlight card and the dimming layer behind it) found by its text, e.g. "Save time during
 * incidents with templates" on Jira admin pages. Display only: nothing is dismissed on the site.
 */
export async function hideTour(page: Page, text: string) {
  await page.evaluate((text) => {
    for (const p of Array.from(document.querySelectorAll<HTMLElement>(".atlaskit-portal, [data-testid*='spotlight'], [class*='spotlight']"))) {
      if (p.closest("[data-screenshot-tweak]")) continue;
      if ((p.innerText || "").includes(text)) p.style.setProperty("display", "none", "important");
    }
    // The dimming layer: a full-window fixed box with a translucent background, outside our own overlays
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(".atlaskit-portal *, body > div *"))) {
      if (el.closest("[data-screenshot-tweak]")) continue;
      const st = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (st.position === "fixed" && r.width >= innerWidth - 2 && r.height >= innerHeight - 2 && /rgba\([^)]*,\s*0?\.\d+\)/.test(st.backgroundColor) && !(el.innerText || "").trim())
        el.style.setProperty("display", "none", "important");
    }
  }, text);
}

/**
 * Lighter JSM tweaks for settings and report pages that list no site people: org name, signed-in user, avatars, the
 * Jira Product Discovery sidebar promo. Skips the site users lookup of jsmTweaks(), which can take minutes when the
 * test site is slow.
 */
export async function settingsTweaks(page: Page, s: Settings, me = FAKE_PEOPLE[5]) {
  test.info().setTimeout(Math.max(test.info().timeout, 360_000));
  await renameOrg(page, s.test_org, s.display_org_name);
  await fakeSignedInUser(page, me);
  await fakeProfileNames(page, FAKE_PEOPLE.filter((n) => n !== me));
  await anonymize(page, me.split(" ").map((w) => w[0]).join(""), FAKE_PEOPLE);
  await hideTip(page, "Your team is using", 140);
}

/** Knowledge base settings: hides the "Keep knowledge private to your team" promo dialog (display only). */
export async function hideKbPromo(page: Page) {
  await page.getByText("Keep knowledge private to your team").first().waitFor({ timeout: 5_000 }).catch(() => {});
  await hideTour(page, "Keep knowledge private to your team");
  await page.evaluate(() => {
    for (const d of Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')))
      if ((d.innerText || "").includes("Keep knowledge private")) (d.closest(".atlaskit-portal") as HTMLElement | null ?? d).style.setProperty("display", "none", "important");
  });
}
