// Lesson:  AUC-1708 - Manage access to your Confluence site
//          https://community.atlassian.com/learning/lesson/manage-global-permissions-in-confluence
// Image:   #1, Site permissions page (main panel and the Site permissions sidebar link outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT16SPY.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT16SPY'
// Opens Confluence administration > Settings > Permissions > Site permissions. Group names are site data (no
// people), so they are masked rather than faked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { adminLink, expandAdminGroup, hideRolesBanners, openAdminPath, scrollSidebarTo, texts } from "../lib/b4-cadmin";
import { anonymize, renameOrg, spotlightAreas } from "../lib/tweaks";

const groupsTab = (page: Page) => page.locator('[data-testid="global-perms-Internal-tab"]');
const panel = (page: Page) => page.locator("#AkMainContent");

runRecipe({
  file: "AUC-1708-1",
  assetId: "AT16SPY",
  title: "AUC-1708 #1 - Site permissions",
  product: "confluence",

  async navigate(page, s) {
    await openAdminPath(page, s, "/admin/site-permissions", "Site permissions");
    await groupsTab(page).locator("tbody tr").first().waitFor({ timeout: 30_000 });
    await expandAdminGroup(page, "Permissions");
    await page.waitForTimeout(1_000);
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await hideRolesBanners(page);
    await renameOrg(page, s.test_org, s.display_org_name);
    await anonymize(page);
    // Sidebar as in the lesson: Site permissions near the bottom of the window
    await scrollSidebarTo(page, adminLink(page, "site-permissions-site-admin"), 640);
    const h1 = page.locator("h1", { hasText: "Site permissions" }).first();
    await spotlightAreas(page, [adminLink(page, "site-permissions-site-admin"), [h1, groupsTab(page).locator("tbody tr").nth(4).or(groupsTab(page).locator("tbody tr").last()).first()]]);
  },

  // The groups and their member counts are site data
  mask: (page) => [groupsTab(page).locator("tbody"), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Page title 'Site permissions' with a Manage groups button", async () => {
      const h1 = (await page.locator("h1").first().innerText()).trim();
      const manage = await panel(page).getByRole("link", { name: /Manage groups/ }).or(panel(page).getByRole("button", { name: /Manage groups/ })).first().isVisible();
      return { pass: h1 === "Site permissions" && manage, detail: `"${h1}"; Manage groups ${manage ? "present" : "missing"}` };
    });

    await c.check("Description 'Manage what different groups of users can do on your Confluence site.'", async () => {
      const t = await panel(page).getByText(/Manage what different groups of users can do on your Confluence site/).first().isVisible();
      return { pass: t, detail: t ? "Same text" : "Text changed or missing" };
    });

    await c.check("Search box 'Enter group name', Filters and Edit", async () => {
      const search = await page.getByPlaceholder("Enter group name").isVisible();
      const filters = await panel(page).getByRole("button", { name: "Filters", exact: true }).isVisible();
      const edit = await groupsTab(page).getByRole("button", { name: "Edit", exact: true }).isVisible();
      return { pass: search && filters && edit, detail: `Search ${search}, Filters ${filters}, Edit ${edit}` };
    });

    await c.check("Groups table columns: Groups (n), Personal Space, Create Space", async () => {
      const heads = await texts(groupsTab(page).locator("thead th"));
      const pass = heads.length === 3 && /^Groups \(\d+\)$/.test(heads[0]) && heads[1] === "Personal Space" && heads[2] === "Create Space";
      return { pass, detail: `Now: ${heads.join(", ")}` };
    });

    await c.check("Admin groups carry a CONFLUENCE ADMIN tag", async () => {
      const tag = await groupsTab(page).getByText(/^confluence admin$/i).first().isVisible();
      return { pass: tag, detail: tag ? "Tag shown" : "No CONFLUENCE ADMIN tag in the table" };
    });

    await c.check("Sidebar: Permissions group starts with Site permissions (selected), then Roles central, Bulk space access", async () => {
      const current = await adminLink(page, "site-permissions-site-admin").getAttribute("aria-current");
      const labels = (await texts(page.locator('[data-testid="app-navigation-admin-container"] a'))).map((l) => l.replace(/\s*New$/, ""));
      const at = labels.indexOf("Site permissions");
      const got = labels.slice(at, at + 3);
      const pass = current === "page" && JSON.stringify(got) === JSON.stringify(["Site permissions", "Roles central", "Bulk space access"]);
      return { pass, detail: `aria-current=${current}; Now: ${got.join(", ")}` };
    });
  },
});
