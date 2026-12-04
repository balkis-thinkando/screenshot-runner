// Lesson:  AUC-13463 - Jira project template types
//          https://community.atlassian.com/learning/lesson/jira-project-template-types
// Image:   #1 (Space templates browser with the Software development category selected: Kanban and Scrum cards)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12KO.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12KO'
// Opens the Marketing Content board, clicks "Create space" (the + next to Spaces in the sidebar), which opens the
// Space templates browser, and selects the Software development category. No template is opened, nothing is created.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { basicTweaks } from "../lib/b3-jreports";
import { lines, openAndWait } from "../lib/b4-jspaces";

const browser = (page: Page) => page.getByRole("dialog").filter({ hasText: "Space templates" }).first();
const scope = (page: Page) => browser(page).or(page.locator("body")).first();
const category = (page: Page) => scope(page).getByText("Software development", { exact: true }).first();

runRecipe({
  file: "AUC-13463-1",
  assetId: "AT12KO",
  title: "AUC-13463 #1 - Space templates browser",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/jira/core/projects/MC/board", (p) => p.getByRole("button", { name: "Create space" }), "Marketing Content board");
    await page.getByRole("button", { name: "Create space" }).first().click();
    await page.getByText("Space templates", { exact: true }).first().waitFor({ timeout: 60_000 });
    await category(page).waitFor({ timeout: 30_000 });
    await category(page).click();
    await page.getByText("Scrum", { exact: true }).first().waitFor({ timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(2_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await basicTweaks(page, s);
  },

  async checks(page, c) {
    await c.check("Title 'Space templates' with a close button", async () => {
      const t = await page.getByText("Space templates", { exact: true }).first().isVisible().catch(() => false);
      // The close (X) button sits in the top-left corner; its label varies
      const x = await page.evaluate(() =>
        Array.from(document.querySelectorAll("button")).some((b) => {
          const r = b.getBoundingClientRect();
          return r.width > 0 && r.left < 80 && r.top < 80;
        }),
      );
      return { pass: t && x, detail: `Title: ${t}; close: ${x}` };
    });
    await c.check("Categories: Made for you, Custom templates, Software development, Service management, Work management, Product management, Marketing, Human resources, Finance, Design, Personal, Operations, Legal, Sales, Analytics", async () => {
      const have = await lines(page.locator("body"));
      const want = ["Made for you", "Custom templates", "Software development", "Service management", "Work management", "Product management",
        "Marketing", "Human resources", "Finance", "Design", "Personal", "Operations", "Legal", "Sales", "Analytics"];
      const missing = want.filter((w) => !have.some((h) => h === w || h.startsWith(w + " ")));
      const extra = ["Import data", "Create with Rovo", "CATEGORIES", "Customer service"].filter((w) => have.includes(w));
      return { pass: !missing.length, detail: `Missing: ${missing.join(", ") || "none"}${extra.length ? `; new in the list: ${extra.join(", ")}` : ""}` };
    });
    await c.check("Software development selected", async () => {
      const sel = await category(page).evaluate((el) => {
        const a = el.closest("a, button, [role=tab], [role=link], li");
        return a ? a.getAttribute("aria-current") ?? a.getAttribute("aria-selected") ?? "" : "";
      }).catch(() => "");
      const heading = (await lines(page.locator("body"))).filter((l) => l === "Software development").length >= 2;
      return { pass: heading, detail: `Heading shown: ${heading}; selected state: "${sel}"` };
    });
    await c.check("Description 'Plan, track and release great software...'", async () => {
      const ok = await page.getByText(/^Plan, track and release great software/).first().isVisible().catch(() => false);
      return { pass: ok, detail: ok ? "Present" : "Missing" };
    });
    await c.check("First template cards: Kanban and Scrum (Jira)", async () => {
      const k = await page.getByText("Kanban", { exact: true }).first().isVisible().catch(() => false);
      const sc = await page.getByText("Scrum", { exact: true }).first().isVisible().catch(() => false);
      const inView = async (t: string) => {
        const b = await page.getByText(t, { exact: true }).first().boundingBox().catch(() => null);
        return !!b && b.y + b.height < 800;
      };
      const kv = k && (await inView("Kanban"));
      const sv = sc && (await inView("Scrum"));
      const first = ["Get started with a prompt", "Agentic engineering"];
      const shown: string[] = [];
      for (const t of first) if (await inView(t)) shown.push(t);
      return {
        pass: kv && sv,
        detail: `Kanban: ${k}${k && !kv ? " (below the fold)" : ""}; Scrum: ${sc}${sc && !sv ? " (below the fold)" : ""}${shown.length ? `; UI change: the first cards are now ${shown.join(", ")}` : ""}`,
      };
    });
    await c.check("'Import data to a new space' link at the top", async () => {
      const ok = await page.getByText(/Import data to a new space/).first().isVisible().catch(() => false);
      return { pass: ok, detail: ok ? "Present" : "Missing (UI change: Import data is now an item in the left list)" };
    });
  },
});
