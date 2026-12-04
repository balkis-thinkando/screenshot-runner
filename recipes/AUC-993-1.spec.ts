// Lesson:  AUC-993 - Create relationships between object types in Assets
//          https://community.atlassian.com/learning/lesson/create-relationships-between-object-types-in-assets
// Image:   #1 (Schema graph dialog: View: All object types, graph of the schema's object types and their references, People
//          selected with its attributes (reference attributes show the referenced type) in the side panel; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/55pdu251hf082yi1odv05sl233t7yekg.png
// Recipe:  public.screenshot_recipes where asset_id = '55pdu251hf082yi1odv05sl233t7yekg'
// Opens the People schema (A_PEOP, stand-in for the lesson's People schema) and clicks Schema graph. Nothing is edited.
// Test data: the site's People schema has three object types (People, Department, Cost center), the lesson's has nine.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, openSchema, PEOPLE_SCHEMA, textOf } from "../lib/b3-jsm";
import { assetsTweaks, moreTime } from "../lib/b4-assets";

const dialog = (page: Page) => page.getByRole("dialog").filter({ hasText: "Schema graph" }).first();

runRecipe({
  file: "AUC-993-1",
  assetId: "55pdu251hf082yi1odv05sl233t7yekg",
  title: "AUC-993 #1 - Assets schema graph with object type attributes",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openSchema(page, s, PEOPLE_SCHEMA);
    await page.getByRole("button", { name: /Schema graph/ }).first().click();
    await dialog(page).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(4_000);
    await page.mouse.move(1279, 799);
  },

  tweak: (page, s) => assetsTweaks(page, s),

  async checks(page, c) {
    await c.check("Dialog 'Schema graph' with close button", async () => {
      const v = await dialog(page).isVisible().catch(() => false);
      const close = await dialog(page).getByRole("button", { name: /Close/ }).first().isVisible().catch(() => false);
      return { pass: v && close, detail: `Dialog: ${v}; close: ${close}` };
    });
    await checkTexts(c, "View: All object types", page, ["View", "All object types"], dialog(page));
    await c.check("Graph shows the People object type with related types (Department)", async () => {
      const text = await textOf(dialog(page));
      const missing = ["People", "Department"].filter((t) => !text.includes(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "Present (test data: 3 object types, the lesson shows 9)" };
    });
    await checkTexts(c, "Side panel: People, Go to object type, Attributes Key, Name, Created, Updated", page, ["Go to object type", "Attributes", "Key", "Name", "Created", "Updated"], dialog(page));
    await c.check("Side panel lists a reference attribute to another object type (Department)", async () => {
      const text = await textOf(dialog(page));
      const refs = (text.match(/Department/g) ?? []).length;
      return { pass: refs >= 2, detail: `"Department" shown ${refs} times (graph node and attribute type expected)` };
    });
  },
});
