// Lesson:  AUC-406 - Create Confluence databases
//          https://community.atlassian.com/learning/lesson/create-confluence-databases
// Image:   #2, section "Create views and analyze your data" (the same database, sidebar closed, in the board view
//          "Newly created" grouped by Priority: High, Medium, Low columns of cards; the view tabs outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12Z1.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12Z1'
// Opens "Requirements database (test)" in SyncUp (batch 5 test data, 8 Dec 2026), hides the sidebar (display only) and
// clicks the "Newly created" view tab (switching views changes nothing in the database). Cards are not edited.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { confPeopleTweaks, dbFrame, openDatabase } from "../lib/b5-conf";

const f = dbFrame;
/** A view tab: the button or tab around the view name (so the outline includes its icon). */
const tab = (page: Page, name: string) =>
  f(page).locator("button, [role='button'], [role='tab'], a").filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) }).first();
const addView = (page: Page) => f(page).getByRole("button", { name: "Add view" }).first();
/** "1 more..." button: the view tabs that do not fit collapse into it. */
const moreViews = (page: Page) => f(page).getByRole("button", { name: /^\d+ more/ }).first();
const visible = async (l: ReturnType<typeof addView>) => l.isVisible().catch(() => false);
const column = (page: Page, name: string) => f(page).getByText(name, { exact: true }).first();

runRecipe({
  file: "AUC-406-2",
  assetId: "AT12Z1",
  title: "AUC-406 #2 - Database board view grouped by priority",
  product: "confluence",

  async navigate(page, s) {
    await openDatabase(page, s);
    await f(page).getByText("Newly created", { exact: true }).first().click();
    await f(page).getByRole("button", { name: /^Group/ }).first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(3_000);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    const areas = [];
    for (const l of [tab(page, "All requirements"), tab(page, "Newly created"), moreViews(page), addView(page)]) if (await visible(l)) areas.push(l);
    await spotlightAreas(page, [areas]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("View tabs All requirements and Newly created, and Add view (+)", async () => {
      const a = await visible(tab(page, "All requirements"));
      const n = await visible(tab(page, "Newly created"));
      const plus = await visible(addView(page));
      const more = (await moreViews(page).innerText().catch(() => "")).trim();
      return {
        pass: a && n && plus,
        detail: `All requirements: ${a}${!a && more ? ` (collapsed into a "${more}" button)` : ""}; Newly created: ${n}; Add view: ${plus}`,
      };
    });

    await c.check("Toolbar: Filter, Group 1, Sort, Hide, Settings", async () => {
      const want = ["Filter", "Group", "Sort", "Hide", "Settings"];
      const have = [];
      for (const w of want) if (await f(page).getByRole("button", { name: new RegExp(`^${w}`) }).first().isVisible().catch(() => false)) have.push(w);
      const group = (await f(page).getByRole("button", { name: /^Group/ }).first().innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      return { pass: have.length === 5 && /1/.test(group), detail: `Buttons: ${have.join(", ")}; group button: ${group}` };
    });

    await c.check("Board columns High, Medium, Low", async () => {
      const have = [];
      for (const n of ["High", "Medium", "Low"]) if (await column(page, n).isVisible().catch(() => false)) have.push(n);
      return { pass: have.length === 3, detail: `Columns: ${have.join(", ")}` };
    });

    await c.check("Cards show Description, Asset file, Status and Launch date", async () => {
      const t = (await f(page).locator("body").innerText()).replace(/\s+/g, " ");
      const want = ["Description", "Asset file", "Status", "Launch date"];
      const missing = want.filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing on cards: ${missing.join(", ")}` : "All four fields" };
    });

    await c.check("Add entry at the bottom of each column", async () => {
      const n = await f(page).getByRole("button", { name: "Add entry" }).count();
      return { pass: n >= 3, detail: `${n} Add entry buttons` };
    });
  },
});
