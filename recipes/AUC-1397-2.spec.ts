// Lesson:  AUC-1397 - Develop Jira work items using Confluence
//          https://community.atlassian.com/learning/lesson/develop-jira-work-items-using-confluence
// Image:   #2, a SWOT table selected on a page and the "Create Jira work items" panel on the right: "Use Rovo to
//          generate summary and description" on, Site, Space, Configure, three suggested work items (New Feature),
//          Cancel and Create all (panel outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT1344.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT1344'
// Opens the SyncUp "Engineering onboarding guide" (the lesson uses a Marketing campaign page), selects the first
// paragraph and the info panel under it and picks "Create Jira work item" from the selection toolbar's More menu.
// Create is never clicked. Rovo's suggestions are masked. Byline names are fake names.
// On the test site (4 Dec 2026) a selection of several blocks still opens the single-item form (Space, Work type,
// Request type, Summary); the multi-item list did not show for a paragraph, panel or table selection.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE, renameOrg } from "../lib/tweaks";
import { dimAreas, fakePeopleLinks, PAGE } from "../lib/b3-conf";
import { fakeByline, hideBackToTop, hideTooltips } from "../lib/b2-editor";
import { hideSideButtons, jiraForm, jiraPanel, markJiraPanel, openCreateJiraFromSelection, openPageOf } from "../lib/b4-cspace";

const firstPara = (page: Page) => page.locator(".ak-renderer-document p").filter({ hasText: /\S.{40,}/ }).first();
const infoPanel = (page: Page) => page.locator(".ak-renderer-document [data-panel-type], .ak-renderer-document .ak-editor-panel").first();

runRecipe({
  file: "AUC-1397-2",
  assetId: "AT1344",
  title: "AUC-1397 #2 - Create Jira work items panel with Rovo",
  product: "confluence",

  async navigate(page, s) {
    await openPageOf(page, s, PAGE);
    const a = (await firstPara(page).boundingBox())!;
    const b = (await infoPanel(page).boundingBox())!;
    // One drag from the paragraph to the end of the panel (a box around both)
    await page.evaluate(([a, b]) => {
      const d = document.createElement("div");
      d.setAttribute("data-screenshot-area", "jira-selection");
      d.style.cssText = `position:fixed;pointer-events:none;left:${a.x}px;top:${a.y}px;width:${Math.max(a.width, b.width)}px;height:${b.y + b.height - a.y}px`;
      document.body.appendChild(d);
    }, [a, b] as const);
    await openCreateJiraFromSelection(page, page.locator('[data-screenshot-area="jira-selection"]'));
  },

  async tweak(page, s) {
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await fakeByline(page, FAKE_PEOPLE[0]);
    await fakePeopleLinks(page);
    await anonymize(page, "ER", FAKE_PEOPLE);
    await hideBackToTop(page);
    await hideTooltips(page);
    await hideSideButtons(page);
    await markJiraPanel(page);
    await dimAreas(page, [jiraPanel(page)]);
    await page.mouse.move(1279, 799);
  },

  // Rovo drafts the summaries
  mask: (page) => [jiraForm(page).getByRole("textbox")],

  async checks(page, c) {
    const text = async () =>
      ((await jiraPanel(page).innerText().catch(() => "")) + "\n" + (await jiraForm(page).locator("body").innerText().catch(() => ""))).replace(/[ \t]+/g, " ");

    await c.check("Panel title 'Create Jira work items'", async () => {
      const t = (await text()).match(/Create Jira work items?/)?.[0];
      return { pass: t === "Create Jira work items", detail: `Title: ${t ?? "none"}` };
    });

    await c.check("'Use Rovo to generate summary and description' toggle, on", async () => {
      const cb = jiraPanel(page).getByRole("checkbox", { name: /Use Rovo/ }).or(jiraPanel(page).getByRole("switch", { name: /Use Rovo/ })).first();
      const on = (await cb.count()) ? await cb.isChecked().catch(() => null) : null;
      const shown = /Use Rovo to generate summary and description/.test(await text());
      return { pass: shown && on !== false, detail: `Toggle text: ${shown}; on: ${on ?? "unknown"}` };
    });

    await c.check("Site and Space shown, with a Configure button", async () => {
      const t = await text();
      const configure =
        (await jiraForm(page).getByRole("button", { name: "Configure" }).isVisible().catch(() => false)) ||
        (await jiraPanel(page).getByRole("button", { name: "Configure" }).isVisible().catch(() => false));
      const site = /^Site:/m.test(t);
      return { pass: site && configure, detail: `Site line: ${site}; Configure: ${configure}${configure ? "" : " (the single-item form shows Space, Work type, Request type and Summary fields instead)"}` };
    });

    await c.check("Several suggested work items and Create all", async () => {
      const all =
        (await jiraForm(page).getByRole("button", { name: "Create all" }).isVisible().catch(() => false)) ||
        (await jiraPanel(page).getByRole("button", { name: "Create all" }).isVisible().catch(() => false));
      return { pass: all, detail: all ? "Create all present" : "No suggestion list or Create all: one work item form with Create" };
    });
  },
});
