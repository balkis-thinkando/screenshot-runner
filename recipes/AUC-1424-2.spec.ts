// Lesson:  AUC-1424 - Use page templates in your Confluence space
//          https://community.atlassian.com/learning/lesson/use-page-templates-in-your-confluence-space
// Image:   #2, section "Blueprints are templates with additional features" (the "Meeting notes in space" index page
//          made by the Meeting notes blueprint: Create meeting note button, Incomplete tasks from meetings, Decisions
//          from meetings, All meeting notes; the page and its sidebar shortcut outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/i65kln4m3h17a8535onpos050vx745m4
// Recipe:  public.screenshot_recipes where asset_id = 'i65kln4m3h17a8535onpos050vx745m4'
// Opens "Meeting notes in space" in SyncUp (made by the blueprint with "Weekly sync 8 Dec (test)", batch 5 test data,
// 8 Dec 2026) and scrolls the sidebar to its Shortcuts. Nothing is clicked. Dates in the list are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { B5, confPeopleTweaks, openB5Page, shortcutLink, sidebarToTop } from "../lib/b5-conf";

const main = (page: Page) => page.locator("#AkMainContent");
const body = (page: Page) => page.locator('[data-screenshot-area="mn-body"]');
const h = (page: Page, name: string) => main(page).getByRole("heading", { name, exact: true }).first();

runRecipe({
  file: "AUC-1424-2",
  assetId: "i65kln4m3h17a8535onpos050vx745m4",
  title: "AUC-1424 #2 - Meeting notes blueprint index page",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.meetingIndex);
    await h(page, "Decisions from meetings").waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2_000);
    await sidebarToTop(page);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    // The page area from the title down to the bottom of the window
    await main(page).getByRole("heading", { name: B5.meetingIndex.title }).first().evaluate((t) => {
      let el: HTMLElement | null = t as HTMLElement;
      while (el && !/Decisions from meetings/.test(el.innerText)) el = el.parentElement;
      el?.setAttribute("data-screenshot-area", "mn-body");
    });
    await dimAreas(page, [shortcutLink(page, B5.meetingIndex.title), body(page)]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [main(page).getByText(/ago$|^\w{3} \d{1,2}, \d{4}$/)],

  async checks(page, c) {
    await c.check("Sidebar shortcut to Meeting notes in space", async () => {
      const v = await shortcutLink(page, B5.meetingIndex.title).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "No shortcut under Shortcuts" };
    });

    await c.check("Create meeting note button", async () => {
      const v = await main(page).getByRole("button", { name: "Create meeting note" }).or(main(page).getByRole("link", { name: "Create meeting note" })).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });

    await c.check("Sections: Incomplete tasks from meetings, Decisions from meetings, All meeting notes", async () => {
      const want = ["Incomplete tasks from meetings", "Decisions from meetings", "All meeting notes"];
      const missing = [];
      for (const w of want) if (!(await h(page, w).count())) missing.push(w);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All three" };
    });

    await c.check("Task report heading (lesson: Task report, Looking good, no incomplete tasks)", async () => {
      const v = await h(page, "Task report").isVisible().catch(() => false);
      const t = (await main(page).getByText(/incomplete tasks/i).nth(1).innerText().catch(() => "")).trim();
      return { pass: v, detail: `Task report heading: ${v}; text: ${t.slice(0, 60) || "none"}` };
    });

    await c.check("Decisions table: Title, Decisions", async () => {
      const t = (await main(page).locator("table").filter({ hasText: "Decisions" }).first().locator("th").allInnerTexts().catch(() => [])).map((x) => x.trim());
      return { pass: t.includes("Title") && t.includes("Decisions"), detail: `Columns: ${t.join(", ") || "none"}` };
    });

    await c.check("All meeting notes lists the meeting notes page", async () => {
      const v = await main(page).getByRole("link", { name: B5.meeting.title }).count();
      return { pass: v > 0, detail: v ? "Listed" : `"${B5.meeting.title}" not listed` };
    });
  },
});
