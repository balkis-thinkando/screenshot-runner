// Lesson:  AUC-1496 - How do you administer Confluence?
//          https://community.atlassian.com/learning/lesson/how-do-you-administer-confluence
// Image:   #3, Confluence administration (Mission control) with the settings gear in the top bar outlined
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT16R5K.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT16R5K'
// The lesson image shows only the top of the window (clip). The promotional banner under the title is left as the
// site shows it and masked.

import { runRecipe } from "../lib/recipe";
import { adminButton } from "../lib/confluence";
import { adminLink, openAdminPath, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, renameOrg, spotlight } from "../lib/tweaks";

const nav = '[data-testid="app-navigation-admin-container"]';

runRecipe({
  file: "AUC-1496-3",
  assetId: "AT16R5K",
  title: "AUC-1496 #3 - Confluence administration gear",
  product: "confluence",

  async navigate(page, s) {
    await openAdminPath(page, s, "/admin/center", "Mission control");
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await fakeProfileNames(page);
    await anonymize(page, "AU", FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
    await spotlight(page, adminButton(page), { markers: false });
  },

  // Lesson image: the top 483px of the window
  clip: { x: 0, y: 0, width: 1280, height: 483 },

  // Banners and the first cards change over time
  mask: (page) => [page.locator("#AkMainContent").locator('[data-testid="ga-space-roles-banner"], [data-testid="card-container"], [data-testid="admin-center-suggestion-section"]'), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Settings gear 'Confluence administration' in the top bar, right of Ask Rovo, notifications and help", async () => {
      const gear = await adminButton(page).boundingBox();
      const rovo = await page.getByRole("button", { name: "Ask Rovo", exact: true }).boundingBox();
      const pass = !!gear && !!rovo && gear.x > rovo.x && gear.y < 60;
      return { pass, detail: `Gear ${gear ? `at x=${Math.round(gear.x)}` : "missing"}; Ask Rovo ${rovo ? `at x=${Math.round(rovo.x)}` : "missing"}` };
    });

    await c.check("Sidebar header 'Confluence administration' with a back arrow", async () => {
      const hdr = await page.locator(':text-is("Confluence administration"):visible').first().boundingBox();
      const t = !!hdr && hdr.x < 320;
      const back = await page.getByRole("button", { name: /Go back|Back/ }).or(page.getByRole("link", { name: /Go back|Back/ })).first().isVisible().catch(() => false);
      return { pass: t && back, detail: `Header ${t ? "present" : "missing"}; back ${back ? "present" : "missing"}` };
    });

    await c.check("Monitoring: Mission control (selected), Analytics, Audit log; then Admin tools starting with Automation", async () => {
      const labels = await texts(page.locator(`${nav} [id$="-heading"], ${nav} a`));
      const at = labels.indexOf("Monitoring");
      const got = labels.slice(at, at + 4);
      const tools = labels.indexOf("Admin tools");
      const current = await adminLink(page, "admin-center").getAttribute("aria-current");
      const pass = JSON.stringify(got) === JSON.stringify(["Monitoring", "Mission control", "Analytics", "Audit log"]) && labels[tools + 1] === "Automation" && current === "page";
      return { pass, detail: `Now: ${labels.slice(at, tools + 2).join(", ")}; aria-current=${current}` };
    });

    await c.check("Page title 'Mission control'", async () => {
      const h1 = (await page.locator("h1").first().innerText()).trim();
      return { pass: h1 === "Mission control", detail: `"${h1}"` };
    });
  },
});
