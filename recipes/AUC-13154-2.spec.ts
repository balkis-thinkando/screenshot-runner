// Lesson:  AUC-13154 - Explore work types, fields, and screens in company-managed spaces
//          https://community.atlassian.com/learning/lesson/explore-work-types-fields-and-screens-in-company-managed
// Image:   #2 (the compact Create dialog over the Employee Onboarding board: space EO, work type Task, empty
//          Summary, field buttons, Create another and Create)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14QES.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14QES'
// Opens the Employee Onboarding board and clicks Create in the top bar. Nothing is typed and Create in the dialog is
// never clicked, so no work item is created. Cards behind the dialog are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { basicTweaks } from "../lib/b3-jreports";
import { fakeBoardAvatars } from "../lib/b3-jboards";
import { EO_BOARD, lines, openAndWait } from "../lib/b4-jspaces";

const topCreate = (page: Page) =>
  page.locator('[data-testid="atlassian-navigation--create-button"]').or(page.getByRole("banner").getByRole("button", { name: "Create", exact: true })).first();
const dialog = (page: Page) => page.getByRole("dialog").last();

runRecipe({
  file: "AUC-13154-2",
  assetId: "AT14QES",
  title: "AUC-13154 #2 - Create work item dialog",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, EO_BOARD, (p) => p.getByText("Employee Onboarding", { exact: true }), "Employee Onboarding board");
    await topCreate(page).click();
    await dialog(page).getByRole("button", { name: "Create", exact: true }).first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await fakeBoardAvatars(page);
    await basicTweaks(page, s);
  },

  mask: (page) => [page.locator('[data-testid="platform-board-kit.ui.card.card"]')],

  async checks(page, c) {
    await c.check("Dialog for space EO, work type Task", async () => {
      const t = (await lines(dialog(page))).slice(0, 8);
      const ok = t.some((l) => /^EO$|Employee Onboarding/.test(l)) && t.includes("Task");
      return { pass: ok, detail: `Top of the dialog: ${t.join(" | ").slice(0, 120)}` };
    });
    await c.check("Empty Summary with the description hint", async () => {
      const sum = await dialog(page).getByText("Summary", { exact: true }).or(dialog(page).getByPlaceholder("Summary")).first().isVisible().catch(() => false);
      const hint = await dialog(page).getByText(/Add a description/).first().isVisible().catch(() => false);
      return { pass: sum && hint, detail: `Summary: ${sum}; description hint: ${hint}` };
    });
    await c.check("Field buttons: Assignee (Automatic), priority, Labels, Due date, Start date", async () => {
      const t = await lines(dialog(page));
      const missing = ["Automatic", "Labels", "Due date", "Start date"].filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (shown: ${t.slice(0, 14).join(", ")})` : "All present" };
    });
    await c.check("Footer: Create another and Create", async () => {
      const another = await dialog(page).getByText("Create another").first().isVisible().catch(() => false);
      const create = await dialog(page).getByRole("button", { name: "Create", exact: true }).first().isVisible().catch(() => false);
      return { pass: another && create, detail: `Create another: ${another}; Create: ${create}` };
    });
  },
});
