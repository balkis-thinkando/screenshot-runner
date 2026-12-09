// Lesson:  AUC-406 - Create Confluence databases
//          https://community.atlassian.com/learning/lesson/create-confluence-databases
// Image:   #1, section "Create a Confluence database" (a database from the Product requirements template, sidebar
//          closed, table view "All requirements": User story, Description, Asset file, Priority, Status, Launch date;
//          the add column (+) and Add entry buttons outlined with markers)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT139R.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT139R'
// Opens "Requirements database (test)" in SyncUp (Product requirements template, 5 rows, batch 5 test data, 8 Dec
// 2026) and hides the sidebar (display only). Nothing is added or edited. The database is an iframe.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { markers, spotlightAreas } from "../lib/tweaks";
import { confPeopleTweaks, dbFrame, openDatabase } from "../lib/b5-conf";

const f = dbFrame;
const addEntry = (page: Page) => f(page).getByRole("button", { name: "Add entry" }).first();
const addColumn = (page: Page) => f(page).getByRole("button", { name: /^(Add (column|field|property)|Create (column|field))$/ }).first();

runRecipe({
  file: "AUC-406-1",
  assetId: "AT139R",
  title: "AUC-406 #1 - Database table view with add column and Add entry",
  product: "confluence",

  async navigate(page, s) {
    await openDatabase(page, s);
    await f(page).getByText("User story", { exact: true }).first().waitFor({ timeout: 60_000 });
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    const items = [addColumn(page), addEntry(page)];
    const visible = [];
    for (const i of items) if (await i.isVisible().catch(() => false)) visible.push(i);
    if (visible.length) await spotlightAreas(page, visible);
    if (await addEntry(page).isVisible().catch(() => false)) await markers(page, addEntry(page), "down", [110]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("View tab All requirements", async () => {
      const v = await f(page).getByText("All requirements", { exact: true }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });

    await c.check("Toolbar: Filter, Sort, Hide, Settings, search", async () => {
      const want = ["Filter", "Sort", "Hide", "Settings"];
      const have = [];
      for (const w of want) if (await f(page).getByRole("button", { name: new RegExp(`^${w}`) }).first().isVisible().catch(() => false)) have.push(w);
      const labelled = [];
      for (const w of want) if (await f(page).getByText(w, { exact: true }).first().isVisible().catch(() => false)) labelled.push(w);
      return { pass: have.length === 4 && labelled.length === 4, detail: `Buttons: ${have.join(", ")}; with text labels: ${labelled.join(", ") || "none (icons only)"}` };
    });

    await c.check("Columns: User story, Description, Asset file, Priority, Status, Launch date", async () => {
      const want = ["User story", "Description", "Asset file", "Priority", "Status", "Launch date"];
      const missing = [];
      for (const w of want) if (!(await f(page).getByText(w, { exact: true }).count())) missing.push(w);
      return { pass: !missing.length, detail: missing.length ? `Missing or renamed: ${missing.join(", ")}` : "All six columns" };
    });

    await c.check("Rows with tag lozenges for Priority", async () => {
      const t = (await f(page).locator("body").innerText()).replace(/\s+/g, " ");
      const ok = /As a user, I want to be able to create a database/.test(t) && /\bHigh\b/.test(t) && /\bMedium\b/.test(t) && /\bLow\b/.test(t);
      return { pass: ok, detail: ok ? "Rows and High, Medium, Low tags" : "Rows or priority tags missing" };
    });

    await c.check("Add column (+) button at the end of the header", async () => {
      const v = await addColumn(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "No add column button found" };
    });

    await c.check("Add entry button under the rows", async () => {
      const v = await addEntry(page).isVisible().catch(() => false);
      const text = (await addEntry(page).innerText().catch(() => "")).trim();
      // The lesson shows "+ Add entry"; an icon-only button is a UI change
      return { pass: v && text === "Add entry", detail: v ? (text ? `Button text: ${text}` : "Icon-only + button (no Add entry text)") : "No visible Add entry button under the table" };
    });
  },
});
