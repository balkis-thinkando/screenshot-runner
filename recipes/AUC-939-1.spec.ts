// Lesson:  AUC-939 - Configure knowledge base access and permissions
//          https://community.atlassian.com/learning/lesson/configure-knowledge-base-access-and-permissions
// Image:   #1 (Confluence IT Support space settings > Space access > Anonymous access: intro, "Allow anonymous access in
//          this space" switch (on) and "Manage permissions for anonymous users"; the sidebar item and the switch block
//          outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12RH.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12RH'
// Opens Confluence space settings > Anonymous access of the M0064 Meridian Customer Support knowledge base space
// (MKB, stand-in: the site has no IT Support Confluence space) and expands Space access in the sidebar. The switch is
// never clicked. Test data (Dec 2026): the site blocks anonymous access, so the page shows a notice instead of the switch.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkHeading, checkTexts, openAndWait } from "../lib/b3-jsm";
import { areaRect, checkSwitch, expandSidebar, outlineRects, settingsTweaks } from "../lib/b4-jsm";

const SPACE = "MKB";
const toggle = (page: Page) => page.getByText(/Allow anonymous access/).first();
const manage = (page: Page) => page.getByText(/Manage permissions for anonymous users/).first();
const navItem = (page: Page) => page.getByRole("link", { name: "Anonymous access", exact: true }).first();

runRecipe({
  file: "AUC-939-1",
  assetId: "AT12RH",
  title: "AUC-939 #1 - Anonymous access in Confluence space settings",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, `/wiki/spaces/${SPACE}/settings/permissions/anonymous`, (p) => p.getByRole("heading", { name: "Anonymous access" }));
    // The lesson's sidebar shows Space access expanded (display only)
    await expandSidebar(page, ["Space access"]);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    const sw = page.locator("[role=switch]:visible, input[type=checkbox]:visible").first();
    await outlineRects(page, [await areaRect([navItem(page)]), await areaRect([sw, toggle(page), manage(page)])], { pad: 10 });
  },

  async checks(page, c) {
    await checkHeading(c, "Heading 'Anonymous access'", page, "Anonymous access");
    await checkTexts(c, "Intro: 'If your Confluence site is public, you can grant permissions to people who are not logged in.'", page, ["If your Confluence site is public", "not logged in"]);
    await c.check("Anonymous access allowed for the site (no 'Your organization is currently preventing' message)", async () => {
      const blocked = await page.getByText(/currently preventing the use of anonymous access/).first().isVisible().catch(() => false);
      return { pass: !blocked, detail: blocked ? "Test data: the site blocks anonymous access, so the space switch is not shown" : "Not blocked" };
    });
    await checkSwitch(c, "'Allow anonymous access in this space' switch", page, /Allow anonymous access/, true);
    await c.check("'Manage permissions for anonymous users' link", async () => {
      const v = await manage(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing (the lesson shows it when anonymous access is on)" };
    });
    await checkTexts(c, "Space settings sidebar: Space access > Anonymous access, Public links, Analytics permissions", page, ["Space access", "Anonymous access", "Public links", "Analytics permissions"]);
  },
});
