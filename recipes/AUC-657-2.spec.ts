// Lesson:  AUC-657 - Explore Jira repository integration
//          https://community.atlassian.com/learning/lesson/explore-jira-repository-integration
// Image:   #2, section "View development activity in Jira" (work item MOBL-40 opened over its board; the Development
//          field with "3 branches", "1 commit" and "1 pull request OPEN" outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/102o0ou6aw8313555s21336a4im803v8.png
// Recipe:  public.screenshot_recipes where asset_id = '102o0ou6aw8313555s21336a4im803v8'
// Opens work item MOBL-12 (ITEMS.dev; Jira search lists it with commits, the lesson's MOBL-40 has none) in the
// full-page view, expands the collapsed Development section of the details panel and outlines it. The test site has no connected repository, so the field may
// show no branches, commits or pull requests (reported by checks). Nothing is saved.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { itemTweaks, ITEMS, markBlock, openItem } from "../lib/b5-jreports";

const I = ITEMS.dev;
const dev = (page: Page) => markBlock(page, "Development", /Development\s*\n[\s\S]*\S/, "development", 400);

runRecipe({
  file: "AUC-657-2",
  assetId: "102o0ou6aw8313555s21336a4im803v8",
  title: "AUC-657 #2 - Development field",
  product: "jira",

  async navigate(page, s) {
    await openItem(page, s, I);
    // Development is a collapsed section of the details panel: expand it (a view toggle, nothing saved)
    const head = page.locator("h2", { hasText: /^Development$/ }).first();
    await head.scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => {});
    const toggle = page.locator("button[aria-expanded]").filter({ has: head }).first();
    if ((await toggle.getAttribute("aria-expanded", { timeout: 5_000 }).catch(() => null)) === "false") await toggle.click();
    else if (!(await toggle.count())) await head.click({ timeout: 5_000 }).catch(() => {});
    await page.waitForTimeout(3_000);
    await (await dev(page)).scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await itemTweaks(page, s);
    if (await (await dev(page)).isVisible().catch(() => false)) await spotlight(page, await dev(page), { markers: false });
  },

  mask: (page) => [page.locator("[data-screenshot-area=\"development\"]").getByText(/ago$/)],

  async checks(page, c) {
    await c.check("Development field in the details panel", async () => {
      const v = await (await dev(page)).isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await c.check("Development shows branches, commits and a pull request", async () => {
      const t = (await (await dev(page)).innerText().catch(() => "")).replace(/\s+/g, " ");
      const want = [/\d+ branch(es)?/, /\d+ commits?/, /\d+ pull requests?/];
      const missing = want.filter((w) => !w.test(t)).map(String);
      return { pass: !missing.length, detail: missing.length ? `Needs test data (connected repository): missing ${missing.join(", ")}; field shows "${t.slice(0, 80)}"` : t.slice(0, 80) };
    });
  },
});
