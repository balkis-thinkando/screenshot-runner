// Lesson:  AUC-1749 - Monitor and manage space and site data in Confluence
//          https://community.atlassian.com/learning/lesson/monitor-and-manage-space-and-site-data-in-confluence
// Image:   #3, Application links page (list, Create link button and the Application links sidebar link outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/i20y4sthbw1n6lr2of823kdvmefgr17o.png
// Recipe:  public.screenshot_recipes where asset_id = 'i20y4sthbw1n6lr2of823kdvmefgr17o'
// Opens Confluence administration > Settings > Data management > Application links. Create link is never clicked.
// The linked applications are site data, so the list rows are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { adminLink, expandAdminGroup, hideRolesBanners, openSitePath, scrollSidebarTo, texts } from "../lib/b4-cadmin";
import { anonymize, renameOrg, spotlightAreas } from "../lib/tweaks";

// This older admin page does not render inside #AkMainContent
const main = (page: Page) => page.locator("body");
const title = (page: Page) => main(page).locator("h1:visible, h2:visible").filter({ hasText: /^\s*Application links\s*$/ }).first();
const createLink = (page: Page) => main(page).getByRole("button", { name: "Create link", exact: true }).or(main(page).getByRole("link", { name: "Create link", exact: true })).first();
const rows = (page: Page) => main(page).locator("table:visible tbody tr");

runRecipe({
  file: "AUC-1749-3",
  assetId: "i20y4sthbw1n6lr2of823kdvmefgr17o",
  title: "AUC-1749 #3 - Application links",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, "/wiki/plugins/servlet/applinks/listApplicationLinks", title(page), "Application links");
    await rows(page).first().waitFor({ timeout: 30_000 }).catch(() => {});
    await expandAdminGroup(page, "Data management");
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await hideRolesBanners(page);
    await renameOrg(page, s.test_org, s.display_org_name);
    await anonymize(page);
    await scrollSidebarTo(page, adminLink(page, "applinks-configure-application-links"), 720);
    const table = main(page).locator("table:visible").first();
    await spotlightAreas(page, [adminLink(page, "applinks-configure-application-links"), [title(page), createLink(page), table]]);
  },

  mask: (page) => [rows(page), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Title 'Application links' with a Create link button on the right", async () => {
      const t = await title(page).boundingBox();
      const b = await createLink(page).boundingBox();
      return { pass: !!t && !!b && b.x > t.x + 300, detail: `Title ${t ? "present" : "missing"}; Create link ${b ? "present" : "missing"}` };
    });

    await c.check("Description: application links let you integrate Confluence with another product", async () => {
      const d = await main(page).getByText(/Application links let you integrate Confluence with another Atlassian product or external application/).first().isVisible();
      return { pass: d, detail: d ? "Same text" : "Text changed or missing" };
    });

    await c.check("Table columns: Application, Version, Link type, Status", async () => {
      const heads = (await texts(main(page).locator("table:visible thead th"))).filter(Boolean);
      const want = ["Application", "Version", "Link type", "Status"];
      const pass = want.every((w, i) => heads[i] === w);
      return { pass, detail: `Now: ${heads.join(", ") || "no table"}` };
    });

    await c.check("At least one linked application, each row with a status lozenge and a more actions button", async () => {
      const n = await rows(page).count();
      const status = await texts(rows(page).locator("td:nth-child(4)"));
      const more = await rows(page).getByRole("button").count();
      return { pass: n > 0 && status.length === n && more >= n, detail: `${n} rows; statuses: ${status.join(", ") || "none"}; ${more} row buttons` };
    });

    await c.check("Sidebar: Application links is selected under Data management, between Team calendars and Jira macro repair", async () => {
      const current = await adminLink(page, "applinks-configure-application-links").getAttribute("aria-current");
      const labels = await texts(page.locator('[data-testid="app-navigation-admin-container"] a'));
      const at = labels.indexOf("Application links");
      const pass = current === "page" && labels[at - 1] === "Team calendars" && labels[at + 1] === "Jira macro repair";
      return { pass, detail: `aria-current=${current}; around it: ${labels.slice(Math.max(0, at - 1), at + 2).join(", ")}` };
    });
  },
});
