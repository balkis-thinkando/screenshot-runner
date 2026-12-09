// Lesson:  AUC-996 - Jira asset management (export and import asset data)
//          https://community.atlassian.com/learning/lesson/jira-asset-management
// Image:   #1 (Create import wizard, step Define structure (CSV): Define import structure with Name, Description,
//          Upload a file or import data, Automatically create object types and attributes, More options (Encoding,
//          Concatenator, Empty values, Unknown values, Date format, Date/Time Format); Back and Create import buttons;
//          Name/Description and the More options fields outlined with markers)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/c04et2m36gjfrh43ci62f0q83wo15v8r.png
// Recipe:  public.screenshot_recipes where asset_id = 'c04et2m36gjfrh43ci62f0q83wo15v8r'
// Opens Schema settings > Import of the Hardware assets schema (A_HA), clicks "Create import" (opens the wizard only),
// selects CSV Import and Next. The final "Create import" button is never clicked and nothing is typed or uploaded.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { openAndWait, textOf } from "../lib/b3-jsm";
import { spotlightAreas } from "../lib/tweaks";
import { assetsTweaks, moreTime } from "../lib/b4-assets";

const form = (page: Page) => page.locator("form:visible, main:visible, body").first();
const label = (page: Page, t: string) => page.locator("label:visible").filter({ hasText: new RegExp(`^\\s*${t}`) }).first();
/** The input after a field label (text box, text area or select). */
const field = (page: Page, t: string) => label(page, t).locator("xpath=following::*[self::input[not(@type='hidden')] or self::textarea or @role='combobox'][1]");

runRecipe({
  file: "AUC-996-1",
  assetId: "c04et2m36gjfrh43ci62f0q83wo15v8r",
  title: "AUC-996 #1 - Create import: define import structure",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openAndWait(page, s, "/jira/assets/configure/object-schema/6?tab=import", (p) => p.getByText("Create import"), 240_000);
    // Opens the wizard only; nothing is created at this step
    await page.getByText("Create import", { exact: true }).first().click();
    await page.getByText("CSV Import", { exact: true }).first().waitFor({ timeout: 60_000 });
    await page.getByText("CSV Import", { exact: true }).first().click();
    await page.getByRole("button", { name: "Next" }).first().click();
    await page.getByText(/Define import structure/).first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2_000);
    // The lesson shows More options open
    const more = page.getByRole("button", { name: /More options/ }).first();
    if ((await more.isVisible().catch(() => false)) && (await more.getAttribute("aria-expanded")) !== "true") await more.click();
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await assetsTweaks(page, s);
    const areas = [];
    for (const group of [["Name", "Description"], ["Concatenator", "Empty values", "Unknown values"]]) {
      const parts = [];
      for (const t of group) {
        if (!(await label(page, t).isVisible().catch(() => false))) continue;
        parts.push(label(page, t), field(page, t));
      }
      if (parts.length) areas.push(parts);
    }
    if (areas.length) await spotlightAreas(page, areas);
  },

  async checks(page, c) {
    await c.check("Steps Import type and Define structure", async () => {
      const t = await textOf(form(page));
      const ok = t.includes("Import type") && t.includes("Define structure");
      return { pass: ok, detail: ok ? "Present" : "Missing" };
    });
    await c.check("Heading Define import structure", async () => {
      const v = await page.getByText(/Define import structure/).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await c.check("Fields Name and Description", async () => {
      const missing = [];
      for (const t of ["Name", "Description"]) if (!(await label(page, t).isVisible().catch(() => false))) missing.push(t);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "Present" };
    });
    await c.check("Upload a file from your computer / Import data from a web address; Automatically create object types and attributes", async () => {
      const t = await textOf(form(page));
      const missing = ["Upload a file from your computer", "Import data from a web address", "Automatically create object types and attributes"].filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join("; ")}` : "All present" };
    });
    await c.check("More options: Encoding, Concatenator, Empty values, Unknown values, Date format, Date/Time Format", async () => {
      const t = await textOf(form(page));
      const missing = ["Encoding", "Concatenator", "Empty values", "Unknown values", "Date format", "Date/Time Format"].filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present (scroll needed: below the window)" };
    });
    await c.check("Buttons Back and Create import", async () => {
      const back = await page.getByRole("button", { name: "Back" }).first().count();
      const create = await page.getByRole("button", { name: "Create import" }).count();
      return { pass: back > 0 && create > 0, detail: `Back: ${back > 0}; Create import: ${create > 0}` };
    });
  },
});
