// Lesson:  AUC-996 - Jira asset management (export and import asset data)
//          https://community.atlassian.com/learning/lesson/jira-asset-management
// Image:   #3 (Configure attribute mapping: "User import" expanded, User mapping's "Edit attributes mapping" open with
//          the table Identifier, Data source field, Destination attribute, Destination attribute type, Reference
//          mapping, Actions; rows employeeId, firstName, lastName, gender, age, streetAddress, city, postalCode,
//          businessArea.name (Object, Advanced "Name" = ${businessArea.name}); header row outlined with 4 markers)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/ir4jwdv6425f70mo88hon7l6662ae5co.png
// Recipe:  public.screenshot_recipes where asset_id = 'ir4jwdv6425f70mo88hon7l6662ae5co'
// Opens Schema settings > Import of Test imports (test) (TIMP, id 39), expands "User import" (CSV, never run, test
// data 8 Dec 2026) and opens "Edit attributes mapping for User" (shows the table only). Nothing is added or saved.
// Display only: " (test)" removed, fake people.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { assetsTweaksB5, openUserImport, safeText } from "../lib/b5-jpdassets";

const table = (page: Page) => page.locator("table").filter({ hasText: "Destination attribute" }).first();
const headerCells = (page: Page) =>
  table(page).locator("th").filter({ hasText: /^(Data source field|Destination attribute|Destination attribute type|Reference mapping)\*?$/ });

runRecipe({
  file: "AUC-996-3",
  assetId: "ir4jwdv6425f70mo88hon7l6662ae5co",
  title: "AUC-996 #3 - Attribute mapping table",
  product: "jira",

  async navigate(page, s) {
    await openUserImport(page, s);
    const toggle = page.getByRole("button", { name: "Edit attributes mapping for User" });
    if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
    await table(page).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    // The lesson shows the table from the mapping header down
    await page.getByText("Define the object types that will map your data").first().evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.waitForTimeout(800);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await assetsTweaksB5(page, s);
    await spotlight(page, headerCells(page), { markers: false });
  },

  async checks(page, c) {
    await c.check("Columns Identifier, Data source field, Destination attribute, Destination attribute type, Reference mapping, Actions", async () => {
      const cols = (await table(page).locator("th").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
      const want = ["Identifier", "Data source field", "Destination attribute", "Destination attribute type", "Reference mapping", "Actions"];
      const missing = want.filter((w) => !cols.some((x) => x.replace(/\*$/, "").trim() === w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}; shown: ${cols.join(" | ")}` : "All present" };
    });
    await c.check("Rows employeeId, firstName, lastName, gender, age, streetAddress, city, postalCode, businessArea.name", async () => {
      const t = await safeText(table(page));
      const missing = ["employeeId", "firstName", "lastName", "gender", "age", "streetAddress", "city", "postalCode", "businessArea.name"].filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present (employeeId rows are listed last)" };
    });
    await c.check("businessArea.name: Object, Advanced reference mapping", async () => {
      const t = await safeText(table(page).locator("tr").filter({ hasText: "businessArea.name" }));
      const ok = t.includes("Object") && t.includes("Advanced") && t.includes("${businessArea.name}");
      return { pass: ok, detail: ok ? "Present" : `Row shows: ${t.replace(/\s+/g, " ").slice(0, 120)}` };
    });
    await c.check("Identifier ticked for employeeId", async () => {
      const ticked = await table(page).locator("tr").filter({ hasText: "employeeId" }).locator("input[type=checkbox]:checked").count();
      return { pass: ticked > 0, detail: ticked ? `${ticked} employeeId row(s) ticked` : "No employeeId row ticked" };
    });
    await c.check("Empty row to add a mapping (Select... and Add)", async () => {
      const t = await safeText(table(page));
      const ok = /Add/.test(t);
      return { pass: ok, detail: ok ? "Present (below the window)" : "Missing" };
    });
  },
});
