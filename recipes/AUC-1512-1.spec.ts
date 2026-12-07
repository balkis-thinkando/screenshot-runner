// Lesson:  AUC-1512 - Troubleshoot and audit a Confluence site
//          https://community.atlassian.com/learning/lesson/troubleshoot-and-audit-a-confluence-site
// Image:   #1, User access report for a user and a content item (report and the User access sidebar link outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/x360d202a5eob3tr3wly046w5hkmhj51.png
// Recipe:  public.screenshot_recipes where asset_id = 'x360d202a5eob3tr3wly046w5hkmhj51'
// Read-only: the pickers only choose what to inspect, nothing is saved. The user picked is the test account
// (its first name is read at run time, never written down) and shown as "Andrea Wilson" as in the lesson; the
// content item is the SyncUp "Engineering onboarding guide" (ROVO_PAGE). The CSV report is never downloaded.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { ROVO_PAGE } from "../lib/confluence";
import { adminLink, hideRolesBanners, openSitePath, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, fakeSignedInUser, renameOrg, spotlightAreas } from "../lib/tweaks";

const main = (page: Page) => page.locator("#AkMainContent");
const userPicker = (page: Page) => page.getByRole("combobox", { name: /Search for a user, team, or group/ }).or(page.locator("#react-select-user-access-user-group-picker-input")).first();

runRecipe({
  file: "AUC-1512-1",
  assetId: "x360d202a5eob3tr3wly046w5hkmhj51",
  title: "AUC-1512 #1 - User access audit report",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, "/wiki/admin/user-access", page.locator("#react-select-user-access-user-group-picker-input"), "User access audit");
    await userPicker(page).waitFor({ timeout: 30_000 });
    const first = await page.evaluate(async () => ((await (await fetch("/gateway/api/me")).json()).name as string).split(" ")[0]);
    await userPicker(page).fill(first, { force: true, timeout: 30_000 });
    await page.getByRole("option").first().waitFor({ timeout: 30_000 });
    await page.getByRole("option").first().click();
    await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
    await page.waitForTimeout(3_000);
    // Specific content: pick the test page, if the report offers a content item picker
    const content = main(page).getByRole("combobox").nth(1);
    if (await content.isVisible().catch(() => false)) {
      await content.click({ force: true });
      await page.keyboard.type(ROVO_PAGE.title, { delay: 40 });
      const opt = page.getByRole("option").filter({ hasText: ROVO_PAGE.title }).first();
      if (await opt.waitFor({ timeout: 20_000 }).then(() => true, () => false)) {
        await opt.click();
        await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
        await page.waitForTimeout(3_000);
      } else await page.keyboard.press("Escape");
    }
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await hideRolesBanners(page);
    await fakeSignedInUser(page, FAKE_PEOPLE[0]);
    await fakeProfileNames(page);
    await anonymize(page, "AW", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
    await spotlightAreas(page, [adminLink(page, "user-access"), main(page)]);
  },

  // Contacts and inherited levels depend on site data
  mask: (page) => [main(page).locator("table tbody"), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("User access is selected in the sidebar under Admin tools", async () => {
      const cur = await adminLink(page, "user-access").getAttribute("aria-current");
      const label = (await adminLink(page, "user-access").innerText()).trim();
      return { pass: cur === "page" && label === "User access", detail: `Label "${label}"; aria-current=${cur}` };
    });

    await c.check("'All space access' section with 'Download space permissions report (.CSV)'", async () => {
      const h = await main(page).getByText("All space access", { exact: true }).first().isVisible().catch(() => false);
      const dl = await main(page).getByText(/Download space permissions report/).first().isVisible().catch(() => false);
      return { pass: h && dl, detail: `Heading ${h}; download button ${dl}` };
    });

    await c.check("'Specific content' section with Content item and Permission pickers", async () => {
      const h = await main(page).getByText("Specific content", { exact: true }).first().isVisible().catch(() => false);
      const item = await main(page).getByText("Content item", { exact: true }).first().isVisible().catch(() => false);
      const perm = await main(page).getByText("Permission", { exact: true }).first().isVisible().catch(() => false);
      const heads = await texts(main(page).locator("h2, h3, h4, label"));
      return { pass: h && item && perm, detail: `Specific content ${h}; Content item ${item}; Permission ${perm}. Sections now: ${heads.slice(0, 8).join(", ")}` };
    });

    await c.check("Result banner '<user> can view and comment' and a levels table (All levels, Contacts)", async () => {
      const banner = await main(page).getByText(/can view|can't view|cannot view/).first().isVisible().catch(() => false);
      const heads = await texts(main(page).locator("th"));
      const pass = banner && heads.some((h) => /All levels/.test(h)) && heads.some((h) => /Contacts/.test(h));
      return { pass, detail: `Banner ${banner}; columns: ${heads.join(", ") || "no table"}` };
    });

    await c.check("'Show all levels' toggle", async () => {
      const t = await main(page).getByText("Show all levels").first().isVisible().catch(() => false);
      return { pass: t, detail: t ? "Present" : "Missing" };
    });
  },
});
