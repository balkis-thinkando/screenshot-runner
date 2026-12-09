// Lesson:  AUC-993 - Create relationships between object types in Assets
//          https://community.atlassian.com/learning/lesson/create-relationships-between-object-types-in-assets
// Image:   #3 (IT Employee Assets schema, Laptops object type, Objects view: object list on the left, laptop
//          LAP-01-APP-2939 details with the Model object reference (MacBook Pro) outlined and the Linked objects panel
//          (Outbound references Type of, Owned by, Provided by))
//          https://dam-cdn.atl.orangelogic.com/AssetLink/4y0vf23gag44vb655hj341efn1357n5x.png
// Recipe:  public.screenshot_recipes where asset_id = '4y0vf23gag44vb655hj341efn1357n5x'
// Opens the Hardware assets schema (A_HA, stand-in for IT Employee Assets) at its Laptop object type, which shows its only
// object (MacBook Air M2, A_HA-27) in the detail view, expands its other attributes and outlines the Manufacturer object
// reference (Apple).
// Test data: the laptop's Model attribute is empty, so Manufacturer stands in for the lesson's Model reference.
// The Primary user is a People object named after a site account: shown as a fake name (display only).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, openSchema, outline, textOf, HARDWARE_SCHEMA } from "../lib/b3-jsm";
import { assetsTweaks, LAPTOP_OBJECT, LAPTOP_TYPE, moreTime } from "../lib/b4-assets";

/** The row of an attribute in the object details: the smallest element holding its label and value. */
const attrRow = (page: Page, label: string) =>
  mainArea(page).locator("div, li, tr").filter({ has: page.getByText(label, { exact: true }) }).filter({ hasText: "Apple" }).last();

runRecipe({
  file: "AUC-993-3",
  assetId: "4y0vf23gag44vb655hj341efn1357n5x",
  title: "AUC-993 #3 - Object with an object reference attribute",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openSchema(page, s, HARDWARE_SCHEMA, LAPTOP_TYPE);
    await mainArea(page).getByText(LAPTOP_OBJECT.name).first().waitFor({ timeout: 60_000 });
    // The details show the first attributes only: expand the rest ("N more attributes", display only)
    const more = mainArea(page).getByRole("button", { name: /\d+ more attributes/ }).or(mainArea(page).getByText(/^\d+ more attributes$/)).first();
    await more.waitFor({ timeout: 30_000 }).catch(() => {});
    if (await more.isVisible().catch(() => false)) await more.click();
    const manufacturer = mainArea(page).getByText("Manufacturer", { exact: true }).first();
    await manufacturer.waitFor({ timeout: 60_000 });
    await manufacturer.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(2_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await assetsTweaks(page, s);
    await outline(page, attrRow(page, "Manufacturer"));
  },

  mask: (page) => [page.getByText(/\b\d{4}, \d{1,2}:\d{2}/)],

  async checks(page, c) {
    await checkTexts(c, "Breadcrumbs Assets / Schemas and schema title", page, ["Assets", "Schemas", "Hardware assets"], mainArea(page));
    await c.check("Object type Laptop in Objects view with the object list", async () => {
      const text = await textOf(mainArea(page));
      const ok = text.includes("Laptop") && text.includes(LAPTOP_OBJECT.key);
      return { pass: ok, detail: ok ? "Present" : `Laptop: ${text.includes("Laptop")}; ${LAPTOP_OBJECT.key}: ${text.includes(LAPTOP_OBJECT.key)}` };
    });
    await checkTexts(c, "Object details: Name, Status, Model, Manufacturer", page, ["Name", "Status", "Model", "Manufacturer"], mainArea(page));
    await c.check("An object reference attribute shows the referenced object (Manufacturer: Apple)", async () => {
      const v = await attrRow(page, "Manufacturer").isVisible().catch(() => false);
      const model = await textOf(mainArea(page).locator("div, li, tr").filter({ has: page.getByText("Model", { exact: true }) }).last());
      return { pass: v, detail: `${v ? "Manufacturer shows Apple" : "Missing"}; Model: "${model.replace(/\s+/g, " ").slice(0, 60)}" (test data: empty on the site, the lesson outlines Model)` };
    });
    await c.check("Linked objects panel with Outbound references", async () => {
      const text = await textOf(mainArea(page));
      const ok = text.includes("Linked objects") && text.includes("Outbound references");
      return { pass: ok, detail: ok ? "Present" : `Linked objects: ${text.includes("Linked objects")}; Outbound references: ${text.includes("Outbound references")}` };
    });
  },
});
