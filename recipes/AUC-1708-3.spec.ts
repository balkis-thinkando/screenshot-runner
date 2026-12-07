// Lesson:  AUC-1708 - Manage access to your Confluence site
//          https://community.atlassian.com/learning/lesson/manage-global-permissions-in-confluence
// Image:   #3, Guest access page with the "Default space setup" dialog open (no annotations)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT16SPU.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT16SPU'
// Test data: the lesson page lists one guest and offers "Assign default space". The test site has no guests, so
// the page shows the "No guests added yet" empty state and there is no default space link to open the dialog. The
// recipe reaches Guest access, checks the empty state, and stops as blocked until a guest exists (adding one needs
// the owner's OK). When a guest exists it opens the dialog and picks nothing: Save is never clicked.

import { Page } from "@playwright/test";
import { runRecipe, Blocked } from "../lib/recipe";
import { adminLink, expandAdminGroup, hideRolesBanners, openSitePath, scrollSidebarTo, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, renameOrg } from "../lib/tweaks";

const main = (page: Page) => page.locator("#AkMainContent");
const title = (page: Page) => page.locator("h1:visible").filter({ hasText: /^\s*Guest access\s*$/ }).first();
const assign = (page: Page) => main(page).getByRole("button", { name: /Assign default space/ }).or(main(page).getByRole("link", { name: /Assign default space/ })).first();
const dialog = (page: Page) => page.getByRole("dialog").filter({ hasText: "Default space setup" }).first();

runRecipe({
  file: "AUC-1708-3",
  assetId: "AT16SPU",
  title: "AUC-1708 #3 - Guest access, default space setup",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, "/wiki/admin/guests", title(page), "Guest access");
    await expandAdminGroup(page, "Permissions");
    const empty = await main(page).getByText("No guests added yet").first().isVisible();
    if (empty || !(await assign(page).isVisible())) {
      throw new Blocked("Test data missing: the site has no guests, so Guest access shows its empty state and no 'Assign default space' link");
    }
    await assign(page).click();
    await dialog(page).waitFor({ timeout: 15_000 });
    await page.waitForTimeout(1_000);
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await hideRolesBanners(page);
    await fakeProfileNames(page, [FAKE_PEOPLE[3], ...FAKE_PEOPLE]);
    await anonymize(page, "JE", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
    await scrollSidebarTo(page, adminLink(page, "guests-site-admin"), 530);
  },

  mask: (page) => [main(page).locator("table tbody"), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Guest access is selected in the sidebar, in the Permissions group", async () => {
      const cur = await adminLink(page, "guests-site-admin").getAttribute("aria-current");
      return { pass: cur === "page", detail: `aria-current=${cur}` };
    });

    await c.check("Dialog 'Default space setup' with its description and a Default space picker", async () => {
      const d = dialog(page);
      const desc = await d.getByText(/All future guest users will be automatically added to this space/).isVisible();
      const label = await d.getByText("Default space", { exact: true }).isVisible();
      return { pass: desc && label, detail: `Description ${desc}; Default space label ${label}` };
    });

    await c.check("Dialog buttons: Cancel and Save", async () => {
      const b = await texts(dialog(page).getByRole("button"));
      return { pass: b.includes("Cancel") && b.includes("Save"), detail: `Buttons: ${b.join(", ")}` };
    });

    await c.check("Behind the dialog: guest search, 'Guests with no access' and More filters", async () => {
      const search = await main(page).getByPlaceholder(/Enter a name or email/).isVisible().catch(() => false);
      const noAccess = await main(page).getByText("Guests with no access").first().isVisible().catch(() => false);
      const more = await main(page).getByText("More filters").first().isVisible().catch(() => false);
      return { pass: search && noAccess && more, detail: `Search ${search}; Guests with no access ${noAccess}; More filters ${more}` };
    });
  },
});
