// Lesson:  AUC-339 - Explore Atlassian admin roles
//          https://community.atlassian.com/learning/lesson/explore-atlassian-admin-roles
// Image:   #1, Atlassian Administration > Directory > Users > a user's profile, Site admin tab (no annotations)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/r4jvui360h4481qy654t4v4qf6h0pl3i.png
// Recipe:  public.screenshot_recipes where asset_id = 'r4jvui360h4481qy654t4v4qf6h0pl3i'
// Stand-in: the user shown is the test account itself (an org and site admin), opened by its account ID read at run
// time, never written down. Its name becomes "Jennifer Evans" as in the lesson and its email a placeholder. Only the
// Site admin tab is selected: Grant access, Add to group and Revoke are never clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { openOrgOverview, sidebar } from "../lib/admin";
import { slowTest, texts } from "../lib/b4-cadmin";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";

// Admin pages have no <main>: the page content, without the sidebar
const content = (page: Page) => page.locator("body");
const siteTab = (page: Page) => page.getByRole("tab", { name: /^Site admin/ }).first();

runRecipe({
  file: "AUC-339-1",
  assetId: "r4jvui360h4481qy654t4v4qf6h0pl3i",
  title: "AUC-339 #1 - User profile, Site admin tab",
  product: "admin",

  async navigate(page, s) {
    slowTest();
    await openOrgOverview(page, s);
    const org = page.url().match(/\/o\/[0-9a-f-]+/)![0];
    const id = await page.evaluate(async () => (await (await fetch("/gateway/api/me")).json()).account_id as string);
    await page.goto(`https://admin.atlassian.com${org}/users/${id}`, { waitUntil: "commit" });
    await page.getByRole("tab").first().waitFor({ timeout: 60_000 });
    await page.keyboard.press("Escape"); // onboarding pop-ups
    await siteTab(page).click();
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(2_000);
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await fakeSignedInUser(page, FAKE_PEOPLE[3]);
    await anonymize(page, "JE", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
  },

  // Last seen and the app count change
  mask: (page) => [page.getByText(/^Last seen/), page.getByText(/^\d+ apps?$/)],

  async checks(page, c) {
    await c.check("Sidebar: Directory expanded with Users selected", async () => {
      const users = page.locator(sidebar).getByRole("link", { name: "Users", exact: true }).first();
      const cur = await users.getAttribute("aria-current").catch(() => null);
      return { pass: cur === "page", detail: `Users aria-current=${cur}` };
    });

    await c.check("Header: 'Users' breadcrumb, user name with a 'Site admin' tag", async () => {
      const crumb = await page.getByRole("link", { name: "Users", exact: true }).count();
      const h1 = page.locator("h1").first();
      const tag = await h1.locator("xpath=..").getByText(/^(Site admin|Organization admin|Org admin)$/).first().innerText().catch(() => "");
      return { pass: crumb >= 2 && tag === "Site admin", detail: `Users links: ${crumb}; tag next to the name: "${tag || "none"}" (the test account is an org admin)` };
    });

    await c.check("Actions: Grant access, Add to group and a more actions button", async () => {
      const btns = await texts(content(page).getByRole("button"));
      const want = ["Grant access", "Add to group"].filter((w) => !btns.includes(w));
      return { pass: !want.length, detail: want.length ? `Missing: ${want.join(", ")}. Buttons now: ${btns.slice(0, 8).join(", ")}` : "Present" };
    });

    await c.check("Status card 'Active' with 'Last seen ...'", async () => {
      const active = await content(page).getByText("Active", { exact: true }).first().isVisible();
      const seen = await content(page).getByText(/^Last seen/).first().isVisible().catch(() => false);
      return { pass: active && seen, detail: `Active ${active}; Last seen ${seen}` };
    });

    await c.check("Tabs: App access, Groups, Site admin (selected)", async () => {
      const tabs = await texts(page.getByRole("tab"));
      const sel = await siteTab(page).getAttribute("aria-selected");
      const want = ["App access", "Groups", "Site admin"];
      const pass = want.every((w) => tabs.includes(w)) && sel === "true";
      return { pass, detail: `Tabs: ${tabs.join(", ")}; Site admin selected=${sel}` };
    });

    await c.check("Site admin table: Site, Products, Role, Actions, with a role picker and Revoke", async () => {
      // Only the visible tab's table; header cells also hold a hidden "More actions for ... column" label
      const heads = (await texts(page.locator('[role="tabpanel"]:visible th, table:visible th'))).map((h) => h.replace(/\s*More actions for .*$/, "").trim());
      const revoke = await content(page).getByRole("button", { name: "Revoke" }).first().isVisible().catch(() => false);
      const pass = ["Site", "Products", "Role", "Actions"].every((h) => heads.includes(h)) && revoke;
      return { pass, detail: `Columns: ${heads.join(", ")}; Revoke ${revoke}` };
    });
  },
});
