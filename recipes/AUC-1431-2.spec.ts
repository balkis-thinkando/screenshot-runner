// Lesson:  AUC-1431 - Manage Confluence space content using analytics
//          https://community.atlassian.com/learning/lesson/manage-confluence-space-content-using-analytics
// Image:   #2, Space settings > Analytics, Overview tab with the engagement chart (top of the sidebar outlined,
//          arrow to Analytics)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/16fnw5e47340sx05lb0p3540mfn6pd2r.png
// Recipe:  public.screenshot_recipes where asset_id = '16fnw5e47340sx05lb0p3540mfn6pd2r'
// Stand-in: the lesson uses a Marketing space; the recipe uses the SyncUp course space. The chart is site data
// and is masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { SPACE } from "../lib/b3-conf";
import { openSitePath, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, renameOrg, spotlight } from "../lib/tweaks";

const side = (page: Page) => page.locator("#side-navigation");
const main = (page: Page) => page.locator("#AkMainContent").or(page.locator("main")).first();
const analyticsLink = (page: Page) => side(page).getByRole("link", { name: "Analytics", exact: true }).first();

runRecipe({
  file: "AUC-1431-2",
  assetId: "16fnw5e47340sx05lb0p3540mfn6pd2r",
  title: "AUC-1431 #2 - Space analytics overview",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, `/wiki/spaces/${SPACE.key}/analytics`, page.locator(':text-is("Space analytics"):visible').first(), "Space analytics");
    await main(page).locator("svg").first().waitFor({ timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await fakeProfileNames(page);
    await anonymize(page, "AU", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
    // Outline the top of the sidebar: from "Space settings" down to Analytics
    const top = side(page).getByText("Space settings", { exact: true }).first();
    await spotlight(page, top.or(analyticsLink(page)), { markers: false });
  },

  mask: (page) => [main(page).locator("svg"), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Sidebar top: Mission control, Automation, Content manager, Space details, Analytics (selected)", async () => {
      const labels = await texts(side(page).getByRole("link"));
      const at = labels.indexOf("Mission control");
      const got = labels.slice(at, labels.indexOf("Analytics") + 1);
      const current = await analyticsLink(page).getAttribute("aria-current");
      const want = ["Mission control", "Automation", "Content manager", "Space details", "Analytics"];
      return { pass: JSON.stringify(got) === JSON.stringify(want) && current === "page", detail: `Now: ${got.join(", ")}; aria-current=${current}` };
    });

    await c.check("Title 'Space analytics' and the note 'Only data for pages, live docs, and blogs is currently available'", async () => {
      const note = await main(page).getByText(/Only data for pages, live docs, and blogs is currently available/).first().isVisible();
      return { pass: note, detail: note ? "Same note" : "Note changed or missing" };
    });

    await c.check("Tabs: Overview (selected), Content, Users", async () => {
      const tabs = await texts(main(page).getByRole("tab"));
      return { pass: JSON.stringify(tabs) === JSON.stringify(["Overview", "Content", "Users"]), detail: `Now: ${tabs.join(", ")}` };
    });

    await c.check("Engagement overview with period buttons 7D, 1M, 3M, YTD, All-time", async () => {
      const h = await main(page).getByText("Engagement overview", { exact: true }).first().isVisible();
      const periods = await texts(main(page).getByRole("button").filter({ hasText: /^(7D|1M|3M|YTD|All-time)$/ }));
      const range = await texts(main(page).locator('[data-testid="date-range-dropdown-trigger"]'));
      return { pass: h && periods.length === 5, detail: `Heading ${h ? "present" : "missing"}; period buttons: ${periods.join(", ") || `none (now a date range menu: ${range.join(", ")})`}` };
    });

    await c.check("Chart controls: Daily/Weekly grouping, Total, and Views / Updates series buttons", async () => {
      const t = await main(page).innerText();
      const pass = /\b(Daily|Weekly)\b/.test(t) && /\bTotal\b/.test(t) && /\bViews\b/.test(t) && /\bUpdates\b/.test(t);
      return { pass, detail: pass ? "Present" : "Some chart controls are missing" };
    });
  },
});
