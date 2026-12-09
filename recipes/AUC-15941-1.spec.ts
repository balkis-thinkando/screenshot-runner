// Lesson:  AUC-15941 - Jira Service Management Assets reports
//          https://community.atlassian.com/learning/lesson/jira-service-management-assets-reports
// Image:   #1 (Narrow your dashboard display using global filters: dashboard "Employee laptops" with the Filter (2)
//          panel open: filters Laptop Status and Warranty expiry, Laptop Status values Active, Retired, In Stock,
//          On Order, Ready for pickup, Support Requested, "0 selected", Cancel and Save filters; panel outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14AJG.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14AJG'
// Opens the test dashboard "Employee laptops (test)" (TIMP, test data 8 Dec 2026), closes the feature tours and
// clicks the Laptop Status filter pill (opens the value list; no value is ticked). Dec 2026 UI: dashboard filters
// are pills (Test imports, Laptop Status, Warranty expiry, Reset to default) with a value popup; there is no
// "Filter 2" button, side list or Save filters button any more. Display only: " (test)" removed, fake people.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, openAndWait, settle } from "../lib/b3-jsm";
import { moreTime } from "../lib/b4-assets";
import { spotlightAreas } from "../lib/tweaks";
import { assetsTweaksB5, checkVisible, closeDialogs, safeText, TIMP } from "../lib/b5-jpdassets";

const STATUSES = ["Active", "Retired", "In Stock", "On Order", "Ready for pickup", "Support Requested"];
const pill = (page: Page) => page.getByRole("button", { name: "Laptop Status", exact: true }).first();
/** The value popup of the pill (holds "Data scope" and the status list). */
const popup = (page: Page) => page.getByText("Data scope", { exact: true }).first().locator("xpath=ancestor::*[.//text()[normalize-space()='Support Requested']][1]");

runRecipe({
  file: "AUC-15941-1",
  assetId: "AT14AJG",
  title: "AUC-15941 #1 - Assets dashboard filter values",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openAndWait(page, s, TIMP.dashboard, (p) => p.getByText("Laptop status", { exact: true }), 180_000);
    await closeDialogs(page);
    await settle(page, 1_500);
    await pill(page).click();
    await popup(page).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await assetsTweaksB5(page, s);
    await spotlightAreas(page, [[pill(page), popup(page)]]);
  },

  async checks(page, c) {
    await checkVisible(c, "Dashboard title Employee laptops", page.getByRole("heading", { name: "Employee laptops" }));
    await checkTexts(c, "Filters Laptop Status and Warranty expiry", page, ["Laptop Status", "Warranty expiry"]);
    await checkTexts(c, "Laptop Status values: Active, Retired, In Stock, On Order, Ready for pickup, Support Requested", page, STATUSES, popup(page));
    await c.check("No value selected", async () => {
      const ticked = await popup(page).locator("input[type=checkbox]:checked").count();
      return { pass: ticked === 0, detail: ticked ? `${ticked} ticked` : "None ticked" };
    });
    await checkVisible(c, "Filter button with count", page.getByRole("button", { name: /^Filter\s*2?$/ }), "Dec 2026 UI shows filter pills (Laptop Status, Warranty expiry) instead");
    await c.check("Cancel and Save filters buttons", async () => {
      const t = await safeText(popup(page));
      const ok = t.includes("Save filters") && t.includes("Cancel");
      return { pass: ok, detail: ok ? "Present" : "Missing: the value popup applies values directly (shows Data scope, Filtered on, operator and search)" };
    });
    await checkVisible(c, "Search value box", popup(page).getByPlaceholder(/Search/));
  },

  mask: (page) => [page.locator("table")],
});
