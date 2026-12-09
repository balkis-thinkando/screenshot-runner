// Lesson:  AUC-734 - Create plans in Jira
//          https://community.atlassian.com/learning/lesson/how-to-create-a-plan-in-jira
// Image:   #3, section "Add data to plans" (the plan's Unsaved changes dialog listing two work items created in the
//          plan, marked CREATED; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14P3H.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14P3H'
// Opens "Platform delivery plan (test)" (plan 79, test data) and clicks its Unsaved changes button. The dialog lists
// the plan's 6 unsaved changes (a team, the release "Alpha Release (test)" marked CREATED, 4 work items with changed
// dates). Save changes and Discard selected changes are never clicked; the dialog is captured open.
// Test data: no work item was created in the plan, so no work item row is marked CREATED (the release row is).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { lines } from "../lib/b4-jspaces";
import { openPlan79, PLAN79, planTweaks, plan5Ui } from "../lib/b5-jplans";

const dialog = (page: Page) => page.locator('[role="dialog"]').filter({ has: page.locator(plan5Ui.reviewDialog) }).first();
const table = (page: Page) => page.locator('[data-testid="portfolio-3-portfolio.app-simple-plans.top.title-bar.update-jira.changes-table"]');

runRecipe({
  file: "AUC-734-3",
  assetId: "AT14P3H",
  title: "AUC-734 #3 - Plan Unsaved changes dialog",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s);
    await page.locator(plan5Ui.reviewChanges).click();
    await page.locator(plan5Ui.reviewDialog).waitFor({ timeout: 30_000 });
    await table(page).getByText("Work item", { exact: true }).first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
  },

  // "Last modified" times change every run
  mask: (page) => [table(page).getByText(/\b(ago|now)$/)],

  async checks(page, c) {
    await c.check("Dialog 'Unsaved changes' with 'Save work items and releases created or changed in your plan...' and Read more link", async () => {
      const t = await lines(dialog(page));
      const title = t.includes("Unsaved changes");
      const desc = t.some((l) => l.startsWith("Save work items and releases created or changed in your plan so they update in your space."));
      const more = t.some((l) => l.includes("Read more about saving changes"));
      const extra = t.find((l) => l.startsWith("To assign work items to a team"));
      return { pass: title && desc && more, detail: `Title: ${title}; description: ${desc}; Read more: ${more}${extra ? `; extra line (team in plan): "${extra}"` : ""}` };
    });
    await c.check("Quick selectors 'Changed by me', 'Changed today', 'Selected on timeline' with counts; 'Last modified by: All'", async () => {
      const t = (await lines(dialog(page))).join(" ");
      const ok = /Changed by me\s*\d+/.test(t) && /Changed today\s*\d+/.test(t) && /Selected on timeline\s*\d+/.test(t) && /Last modified by:\s*All/.test(t);
      return { pass: ok, detail: ok ? "All present" : `Dialog text: ${t.slice(0, 200)}` };
    });
    await c.check("Columns: Title, Category, What changed, Current (Jira), New, Last modified", async () => {
      const t = await lines(table(page));
      const missing = ["Title", "Category", "What changed", "Current (Jira)", "New", "Last modified"].filter((h) => !t.includes(h));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Rows: work items with changed fields ('+N fields' / 'N fields'), each with a checkbox", async () => {
      const t = await lines(table(page));
      const items = t.filter((l) => l === "Work item").length;
      const fields = t.filter((l) => /^\+?\d+ fields?$/.test(l)).length;
      const release = t.some((l) => l.startsWith(PLAN79.release));
      return { pass: items >= 2 && fields >= 2, detail: `${items} work item rows; ${fields} 'fields' links; release row: ${release}` };
    });
    await c.check("A work item row marked CREATED", async () => {
      const rows = await table(page).locator('[role="row"], tr').allInnerTexts();
      const created = rows.filter((r) => /CREATED/.test(r) && /Work item/.test(r)).length;
      return { pass: created > 0, detail: created ? `${created}` : "Test data: no work item was created in the plan (CREATED shows only on the release row)" };
    });
    await c.check("Footer: Send update notifications (checked), Discard selected changes, Save changes", async () => {
      const t = await lines(dialog(page));
      const notify = t.includes("Send update notifications");
      const checked = await page.locator('[data-testid="portfolio-3-portfolio.app-simple-plans.top.title-bar.update-jira.notification-toggle.checkbox--hidden-checkbox"]').isChecked().catch(() => false);
      const discard = await page.locator('[data-testid="portfolio-3-portfolio.app-simple-plans.top.title-bar.update-jira.discard-selected-changes"]').isVisible();
      const save = await page.locator('[data-testid="portfolio-3-portfolio.app-simple-plans.top.title-bar.update-jira.save-selected-changes"]').isVisible();
      return { pass: notify && checked && discard && save, detail: `Send update notifications: ${notify} (checked: ${checked}); Discard: ${discard}; Save changes: ${save}` };
    });
  },
});
