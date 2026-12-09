// Lesson:  AUC-1396 - Link a Confluence page to a Jira work item
//          https://community.atlassian.com/learning/lesson/link-confluence-page-to-jira-ticket
// Image:   #1, section "Create Confluence pages from Jira" (a Jira work item with the linked Confluence page open in
//          the preview modal; the page link at the top left of the modal outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT1328.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT1328'
// Opens SYNC-5 and clicks the page under Attachments, which opens the page preview (read-only). Test data: the
// requirements page "Mobile app launch requirements (test)" (SyncUp) mentions SYNC-5, so Jira lists it under
// Attachments (batch 5 test data, 8 Dec 2026). The preview is an iframe: the people tweaks run inside it too.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { jiraPeopleTweaks, openWorkItem } from "../lib/b2-jira";
import { dimAreas } from "../lib/b3-conf";
import { B5, fontsReady, framePeopleTweaks, ME, SYNC_ITEM, failFast, fakeMe } from "../lib/b5-conf";

const modal = (page: Page) => page.locator('[data-testid="modal-dialog"]').first();
const modalTitle = (page: Page) => page.locator('[data-testid="modal-dialog--title"]').first();
const preview = (page: Page) => page.frames().find((f) => f.url().includes(`/pages/${B5.requirements.id}`));

runRecipe({
  file: "AUC-1396-1",
  assetId: "AT1328",
  title: "AUC-1396 #1 - Confluence page preview in a Jira work item",
  product: "jira",

  async navigate(page, s) {
    failFast(page);
    await openWorkItem(page, s, SYNC_ITEM.key, SYNC_ITEM.summary);
    const row = page.getByText(B5.requirements.title, { exact: true }).first();
    await row.scrollIntoViewIfNeeded({ timeout: 30_000 });
    await row.click();
    await modalTitle(page).waitFor({ timeout: 30_000 });
    await page.frameLocator('[data-testid="modal-dialog"] iframe').first().getByText(B5.requirements.title).first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(4_000);
    await fontsReady(page);
  },

  async tweak(page, s) {
    await fakeMe(page, page, s);
    await jiraPeopleTweaks(page, s, ME);
    const f = preview(page);
    if (f) {
      await fakeMe(f, page, s);
      await framePeopleTweaks(f);
    }
    await dimAreas(page, [modalTitle(page)]);
    await page.mouse.move(1279, 799);
  },

  async checks(page, c) {
    await c.check("Modal title links to the page and names it (lesson: page icon, page title, open icon)", async () => {
      const t = (await modalTitle(page).innerText()).replace(/,?\s*\(opens new window\)/, "").trim();
      const href = (await modalTitle(page).locator("a").first().getAttribute("href").catch(() => null)) ?? "";
      const linked = href.includes(B5.requirements.id);
      return { pass: linked && t === B5.requirements.title, detail: `Title text: "${t}"; links to the page: ${linked}` };
    });

    await c.check("Preview shows the page with its title", async () => {
      const f = preview(page);
      const h = f ? await f.getByRole("heading", { name: B5.requirements.title }).first().isVisible().catch(() => false) : false;
      return { pass: h, detail: f ? `Title heading visible: ${h}` : "No page preview frame" };
    });

    await c.check("Preview has Edit, comment, Share and copy link buttons", async () => {
      const f = preview(page);
      if (!f) return { pass: false, detail: "No page preview frame" };
      const want: [string, RegExp][] = [["Edit", /^Edit/], ["Share", /^Share/], ["Copy link", /^Copy link/]];
      const have = [];
      for (const [n, re] of want) if (await f.getByRole("button", { name: re }).or(f.getByRole("link", { name: re })).first().isVisible().catch(() => false)) have.push(n);
      return { pass: have.length === want.length, detail: `Present: ${have.join(", ") || "none"}` };
    });

    await c.check("Close button at the top right of the modal", async () => {
      const v = await modal(page).locator('[data-testid="modal-dialog--close-button"]').isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
