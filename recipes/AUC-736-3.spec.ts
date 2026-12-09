// Lesson:  AUC-736 - Manage dependencies in Jira plans
//          https://community.atlassian.com/learning/lesson/jira-plans-dependencies
// Image:   #3, section "View the Dependencies report" (plan Dependencies tab: filters, Add dependency, work item cards
//          joined by labelled arrows, zoom bar; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/31w2ld13pd608kcy47x05dcw85r816o8
// Recipe:  public.screenshot_recipes where asset_id = '31w2ld13pd608kcy47x05dcw85r816o8'
// Opens the Dependencies tab of "Platform delivery plan (test)" (plan 79, test data: PLAT-33255 blocks PLAT-9 blocks
// PLAT-2754, plan-only). Add dependency is never clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { lines } from "../lib/b4-jspaces";
import { ISSUE_IDS, openPlan79, plan79HeaderChecks, planMain, planTweaks, plan5Ui } from "../lib/b5-jplans";

const D = "portfolio-3-portfolio.app-simple-plans.main.tabs.dependencies";
const card = (page: Page, key: keyof typeof ISSUE_IDS) => page.locator(`[data-testid="${D}.dependencies-graph.nodes.issue-card-${ISSUE_IDS[key]}"]`);

runRecipe({
  file: "AUC-736-3",
  assetId: "31w2ld13pd608kcy47x05dcw85r816o8",
  title: "AUC-736 #3 - Plan Dependencies tab",
  product: "jira",

  async navigate(page, s) {
    await openPlan79(page, s, { tab: "dependencies" });
    await card(page, "PLAT-33255").waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1_500);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await planTweaks(page, s);
  },

  async checks(page, c) {
    await plan79HeaderChecks(page, c);
    await c.check("Dependencies tab selected", async () => {
      const sel = await planMain(page).locator('[aria-current="page"], [aria-selected="true"]').allInnerTexts();
      const ok = sel.some((t) => t.trim() === "Dependencies");
      return { pass: ok, detail: `Selected: ${sel.map((t) => t.trim()).join(", ") || "none"}` };
    });
    await c.check("Toolbar: Roll-up to, Group by, Project, Sprint, Issue, Issue link type, Add dependency", async () => {
      const t = await lines(page.locator(`[data-testid="${D}"]`));
      const want = ["Roll-up to", "Group by", "Project", "Sprint", "Issue", "Issue link type", "Add dependency"];
      const missing = want.filter((w) => !t.includes(w));
      const now = ["Roll-up to", "Group by", "Work item", "Filters", "Add dependency"].filter((w) => t.includes(w));
      return { pass: !missing.length, detail: missing.length ? `UI change, missing: ${missing.join(", ")}; toolbar now: ${now.join(", ")}` : "All present" };
    });
    await c.check("Cards: key, summary, Start date, End date, status (PLAT-33255, PLAT-9)", async () => {
      // The card test ids mark empty wrappers: read the graph's text in order instead
      const t = (await lines(page.locator(`[data-testid="${D}.dependencies-graph"]`))).join(" | ");
      const one = (k: string, status: string) => new RegExp(`${k} \\|.*?Start date \\| \\d{2}/\\d{2}/\\d{4} \\| End date \\| \\d{2}/\\d{2}/\\d{4} \\| ${status}`).test(t);
      const a = one("PLAT-33255", "To Do");
      const b = one("PLAT-9", "In Progress");
      return { pass: a && b, detail: `PLAT-33255 card: ${a}; PLAT-9 card: ${b}${a && b ? "" : `; graph text: ${t.slice(0, 200)}`}` };
    });
    await c.check("Arrows labelled with the link type and lag ('blocks (+Nd)')", async () => {
      const t = await lines(page.locator(`[data-testid="${D}.dependencies-graph"]`));
      const labels = t.filter((l) => /^(blocks|is blocked by|is depended on by|depends on)\b.*\(\+?-?<?\s?\d+d\)$/.test(l));
      const lines_ = await page.locator(`[data-testid^="${D}.dependencies-graph.dependency-line-"]`).count();
      return { pass: labels.length >= 1 && lines_ >= 1, detail: `Labels: ${labels.join(", ") || "none"}; ${lines_} arrows` };
    });
    await c.check("Zoom bar: zoom out, zoom in, percentage, Fit, Reset", async () => {
      const ids = ["zoom-out", "zoom-in", "percentage", "fit", "reset"];
      const missing: string[] = [];
      for (const id of ids) if (!(await page.locator(`[data-testid="${D}.dependencies-graph.zoom-bar.${id}"]`).isVisible().catch(() => false))) missing.push(id);
      const extra = await page.getByText("Zoom on scroll", { exact: true }).first().isVisible().catch(() => false);
      return { pass: !missing.length, detail: `${missing.length ? `Missing: ${missing.join(", ")}` : "All present"}${extra ? "; new 'Zoom on scroll' option" : ""}` };
    });
  },
});
