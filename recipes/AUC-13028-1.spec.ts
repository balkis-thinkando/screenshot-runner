// Lesson:  AUC-13028 - Define a field configuration scheme in Jira (Field schemes, company-managed)
//          https://community.atlassian.com/learning/lesson/define-field-configuration-scheme-jira
// Image:   #1 (Jira admin settings > Work items > Fields > Field schemes; the Create field scheme button is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12OXNW.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12OXNW'
// Opens Jira admin settings > Field schemes. Read only: Create field scheme and the row actions are not clicked.
// Test data: the test site has more field schemes than the lesson (4), so the count and the table are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { checkSidebar, checkSwitchSettings, heading, jadminTweaks, openSettingsPage } from "../lib/b3-jadmin";
import { slow } from "../lib/b4-jadmin";

const createButton = (page: Page) => page.getByRole("button", { name: "Create field scheme", exact: true }).first();
const table = (page: Page) => page.locator("main table, [role=main] table, table").first();

runRecipe({
  file: "AUC-13028-1",
  assetId: "AT12OXNW",
  title: "AUC-13028 #1 - Field schemes list",
  product: "jira",

  async navigate(page, s) {
    slow();
    await openSettingsPage(page, s, "/jira/settings/issues/field-schemes", heading(page, "Field schemes"), "Field schemes");
    await createButton(page).waitFor({ timeout: 30_000 });
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jadminTweaks(page, s);
    await spotlight(page, createButton(page), { markers: false });
  },

  mask: (page) => [table(page), page.getByText(/^\d+ field schemes?$/)],

  async checks(page, c) {
    await checkSwitchSettings(c, page, "Work items");
    await checkSidebar(c, page, "Sidebar: Work types, Workflows, Screens, Fields groups with Field schemes selected",
      ["Work type hierarchy", "Work types", "Work type schemes", "Sub-tasks", "Workflows", "Workflow schemes", "Screens", "Screen schemes",
        "Work type screen schemes", "Fields", "Field schemes", "Priorities", "Priority schemes"], "Field schemes");

    await c.check("Heading 'Field schemes' with 'A field scheme links fields to spaces.'", async () => {
      const h = await heading(page, "Field schemes").isVisible().catch(() => false);
      const d = await page.getByText("A field scheme links fields to spaces.", { exact: true }).first().isVisible().catch(() => false);
      return { pass: h && d, detail: `Heading: ${h}; description: ${d}` };
    });

    await c.check("Create field scheme button", async () => {
      const v = await createButton(page).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });

    await c.check("Search box 'Search field schemes'", async () => {
      // Inside the main area (the top bar has a Search box too)
      const box = page.locator("main input:visible, [role=main] input:visible").first();
      const ph = (await box.getAttribute("placeholder").catch(() => null)) ?? "";
      return { pass: ph === "Search field schemes", detail: ph ? `Placeholder: "${ph}"${ph !== "Search field schemes" ? " (UI change)" : ""}` : "No search box" };
    });

    await c.check("Count line 'N field schemes'", async () => {
      const v = await page.getByText(/^\d+ field schemes?$/).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });

    await c.check("Table columns: Name, Description, Spaces, Fields, Actions", async () => {
      const heads = (await table(page).locator("th").allInnerTexts().catch(() => [] as string[])).map((t) => t.split("\n")[0].trim()).filter(Boolean);
      const missing = ["Name", "Description", "Spaces", "Fields", "Actions"].filter((h) => !heads.includes(h));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}; columns: ${heads.join(", ")}` : "All present" };
    });

    await c.check("Default Field Scheme row with Default tag", async () => {
      const row = table(page).locator("tr").filter({ hasText: "Default Field Scheme" }).first();
      const t = await row.innerText().catch(() => "");
      return { pass: /Default Field Scheme/.test(t) && /\bDefault\b[\s\S]*The default field scheme/.test(t), detail: t ? t.replace(/\s+/g, " ").slice(0, 120) : "Row missing" };
    });
  },
});
