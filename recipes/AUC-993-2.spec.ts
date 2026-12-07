// Lesson:  AUC-993 - Create relationships between object types in Assets
//          https://community.atlassian.com/learning/lesson/create-relationships-between-object-types-in-assets
// Image:   #2 (IT Employee Assets schema, Laptops object type, Attributes tab: attribute table with Object attributes
//          (Owner -> People, Manufacturer -> Organization) and the add-attribute row filled in with Model / Object /
//          Supported laptops / Type of; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/334x1a052rkknbhlq14x84w3kp7vs05e.png
// Recipe:  public.screenshot_recipes where asset_id = '334x1a052rkknbhlq14x84w3kp7vs05e'
// Opens the Hardware assets schema (A_HA, stand-in for IT Employee Assets) at its Laptop object type and switches to
// Attributes. The add-attribute row stays empty: the recipe never types into it or clicks Add.
// Stand-in: Laptop's Object attributes are Model, Manufacturer, Vendor, Primary user (the lesson adds Model).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, openSchema, settle, textOf, viewMode, HARDWARE_SCHEMA } from "../lib/b3-jsm";
import { assetsTweaks, LAPTOP_TYPE, moreTime } from "../lib/b4-assets";

const addButton = (page: Page) => page.getByRole("button", { name: /^Add$/ }).first();

runRecipe({
  file: "AUC-993-2",
  assetId: "334x1a052rkknbhlq14x84w3kp7vs05e",
  title: "AUC-993 #2 - Object type attributes with object references",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openSchema(page, s, HARDWARE_SCHEMA, LAPTOP_TYPE);
    await viewMode(page, "Attributes").click();
    await page.getByText("Type Value").or(page.getByText("Type value")).first().waitFor({ timeout: 30_000 });
    await settle(page);
    // The add-attribute row is under the last attribute, as in the lesson
    await addButton(page).scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => {});
    await addButton(page).evaluate((b) => {
      for (let a = b.parentElement; a; a = a.parentElement) if (a.scrollWidth > a.clientWidth) a.scrollLeft = 0;
    }).catch(() => {});
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  tweak: (page, s) => assetsTweaks(page, s),

  async checks(page, c) {
    await c.check("Object type Laptop with the Attributes switch selected", async () => {
      const h = await textOf(mainArea(page));
      const sel = await viewMode(page, "Attributes").evaluate((e) => e.getAttribute("aria-checked") ?? e.getAttribute("aria-pressed") ?? e.querySelector("input")?.checked?.toString() ?? "").catch(() => "");
      return { pass: h.includes("Laptop") && sel !== "false", detail: `Laptop: ${h.includes("Laptop")}; Attributes selected: ${sel || "unknown"}` };
    });
    await checkTexts(c, "Columns: Name, Description, Type, Type Value, Additional Value, ID, Actions", page, ["Name", "Description", "Type", "Additional Value", "ID", "Actions"], mainArea(page));
    await c.check("Object attributes show their referenced object type", async () => {
      const text = await textOf(mainArea(page));
      const obj = (text.match(/\bObject\b/g) ?? []).length;
      const types = ["Organization", "People", "Hardware model"].filter((t) => text.toLowerCase().includes(t.toLowerCase()));
      return { pass: obj >= 2 && types.length >= 2, detail: `${obj} 'Object' types; referenced types shown: ${types.join(", ") || "none"}` };
    });
    await c.check("Empty add-attribute row with Add button", async () => {
      const v = await addButton(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present (left empty: the lesson types Model / Laptop model / Object / Type of)" : "Missing" };
    });
  },
});
