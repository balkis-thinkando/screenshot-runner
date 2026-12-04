// Lesson:  AUC-13453 - Support your ITSM team with space configurations
//          https://community.atlassian.com/learning/lesson/support-your-itsm-team-with-space-configurations
// Image:   #2 (IT Support space settings > Channels & self service > Portal, Portal groups tab: intro text, Create portal
//          group, groups Common Requests, Workplace devices, Logins and Accounts (expanded: Get a guest Wi-Fi account,
//          Request Office Wi-Fi & VPN, Request system access & software, Add request form), Workplace software; the
//          Portal sidebar item and the expanded group outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q70.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q70'
// Opens IT Support (ITS) space settings > Portal, clicks the Portal groups tab and expands the "Logins and Accounts"
// group (display only). Nothing is created, added or reordered.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkControl, checkTexts, openAndWait, sidebarItem } from "../lib/b3-jsm";
import { areaRect, outlineRects, settingsPath, settingsTweaks } from "../lib/b4-jsm";

/** The page body (this page's main landmark holds no text, Dec 2026). */
const body = (page: Page) => page.locator("body");
const GROUP = "Logins and Accounts";
const FORMS = ["Get a guest Wi-Fi account", "Request Office Wi-Fi & VPN", "Request system access & software"];
const tab = (page: Page) => page.getByRole("tab", { name: "Portal groups" }).first();
const group = (page: Page) => body(page).getByText(GROUP, { exact: true }).first();
/** The expanded group: from its title to its "Add request form" link. */
const groupParts = (page: Page) => [group(page), body(page).getByText(FORMS[2]).first(), group(page).locator("xpath=following::*[normalize-space(.)='Add request form'][1]")];

runRecipe({
  file: "AUC-13453-2",
  assetId: "AT14Q70",
  title: "AUC-13453 #2 - Portal groups with one group expanded",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, settingsPath("ITS", "portal-settings"), (p) => p.getByRole("tab", { name: "Portal groups" }));
    await tab(page).click();
    await page.getByText("Create portal group").first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    // Expand the lesson's group with its chevron (an accordion: nothing is saved). Never click the group title: it
    // opens the group name editor.
    if (await group(page).isVisible().catch(() => false)) {
      const toggle = group(page).locator("xpath=ancestor::*[.//button[@aria-expanded]][1]").locator("button[aria-expanded]").last();
      if ((await toggle.getAttribute("aria-expanded", { timeout: 5_000 }).catch(() => null)) === "false") await toggle.click({ timeout: 10_000 }).catch(() => {});
      await body(page).getByText(FORMS[0]).first().waitFor({ timeout: 15_000 }).catch(() => {});
      await group(page).evaluate((el) => el.scrollIntoView({ block: "center" }), undefined, { timeout: 10_000 }).catch(() => {});
    }
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    // A hover tooltip ("Remove from group") can linger from the chevron click: hide it (display only)
    await page.mouse.move(1279, 799);
    await page.evaluate(() => document.querySelectorAll<HTMLElement>('[role="tooltip"]').forEach((t) => t.style.setProperty("display", "none", "important")));
    await outlineRects(page, [await areaRect([sidebarItem(page, "Portal")]), await areaRect(groupParts(page))], { pad: 6 });
  },

  async checks(page, c) {
    await c.check("Portal groups listed (titles)", async () => {
      const counts = await body(page).getByText(/^\d+ forms?$/).count();
      return { pass: counts > 0, detail: `${counts} groups with a form count` };
    });
    await checkTexts(c, "Breadcrumbs Spaces / IT Support / Space settings, title 'Portal', View Portal", page, ["IT Support", "Space settings", "Portal", "View Portal"], body(page));
    await c.check("Tabs 'Portal configuration' and 'Portal groups' (selected)", async () => {
      const a = await page.getByRole("tab", { name: "Portal configuration" }).first().isVisible().catch(() => false);
      const sel = await tab(page).getAttribute("aria-selected").catch(() => null);
      return { pass: a && sel === "true", detail: `Portal configuration: ${a}; Portal groups selected: ${sel}` };
    });
    await checkTexts(c, "Intro text about portal groups and request types", page, ["Portal groups make it easy for your customers", "Only the request types added to a group are visible on your portal."], body(page));
    await checkControl(c, "'Create portal group' button", page, /Create portal group/);
    await c.check("Groups: Common Requests, Workplace devices, Logins and Accounts, Workplace software", async () => {
      const t = await body(page).innerText().catch(() => "");
      const missing = ["Common Requests", "Workplace devices", GROUP, "Workplace software"].filter((g) => !t.includes(g));
      return { pass: !missing.length, detail: missing.length ? `Missing (site data): ${missing.join(", ")}` : "All present" };
    });
    await checkTexts(c, `'${GROUP}' expanded: ${FORMS.join(", ")}, Add request form`, page, [...FORMS, "Add request form"], body(page));
    await c.check("Group shows its form count ('N forms')", async () => {
      const v = await body(page).getByText(/^\d+ forms?$/).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
