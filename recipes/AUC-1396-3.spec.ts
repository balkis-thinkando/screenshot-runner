// Lesson:  AUC-1396 - Link a Confluence page to a Jira work item
//          https://community.atlassian.com/learning/lesson/link-confluence-page-to-jira-ticket
// Image:   #3, section "Link content between Jira and Confluence" (a Confluence page with the Details panel open;
//          the "Jira work item" row under Connections outlined)
//          https://dam-cdn.atl.orangelogic.com/public/AT131I.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT131I'
// Opens "Mobile app launch requirements (test)" in SyncUp (batch 5 test data, 8 Dec 2026; it is linked to SYNC work
// items by its Epic macro and smart links) and opens the Details panel (a panel, nothing is changed). View counts and
// times are masked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { dimAreas } from "../lib/b3-conf";
import { B5, confPeopleTweaks, openB5Page } from "../lib/b5-conf";

const panel = (page: Page) => page.locator('[data-screenshot-area="details-panel"]');
const jiraRow = (page: Page) => panel(page).locator('[data-screenshot-area="jira-row"]');

/** Marks the Details panel body and its "Jira work items" row (the label's ancestor that also holds the count button). */
async function markPanel(page: Page) {
  const found = await page.locator('[data-testid="details-panel-body"]').first().evaluate((body) => {
    body.setAttribute("data-screenshot-area", "details-panel");
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!/^Jira work items?$/.test((n.nodeValue ?? "").trim())) continue;
      let row = n.parentElement;
      while (row && row !== body && !row.querySelector("button, a")) row = row.parentElement;
      if (row && row !== body) {
        row.setAttribute("data-screenshot-area", "jira-row");
        return true;
      }
    }
    return false;
  });
  if (!found) throw new Error('No "Jira work items" row in the Details panel');
}

runRecipe({
  file: "AUC-1396-3",
  assetId: "AT131I",
  title: "AUC-1396 #3 - Page Details panel with a Jira work item connection",
  product: "confluence",

  async navigate(page, s) {
    await openB5Page(page, s, B5.requirements);
    await page.getByRole("button", { name: "Open Details Panel" }).click();
    await page.getByRole("heading", { name: "Connections", exact: true }).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(2_500);
    await markPanel(page);
  },

  async tweak(page, s) {
    await confPeopleTweaks(page, s);
    await dimAreas(page, [jiraRow(page)]);
    await page.mouse.move(1279, 799);
  },

  mask: (page) => [panel(page).getByText(/ago$|^\w{3} \d{1,2}, \d{4}$/), panel(page).getByRole("link", { name: /^\d+$/ })],

  async checks(page, c) {
    await c.check("Details panel with the owner", async () => {
      const owner = await panel(page).getByText("Owner", { exact: true }).isVisible().catch(() => false);
      return { pass: owner, detail: `Owner shown: ${owner}` };
    });

    await c.check("People rows: Contributors, Creator, Last updated by", async () => {
      const t = ((await panel(page).innerText()).split("Stats")[0] ?? "").replace(/\s+/g, " ");
      const want = ["Contributors", "Creator", "Last updated by"];
      const missing = want.filter((w) => !t.includes(w));
      const now = ["Last updated", "Created"].filter((w) => t.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}; the panel shows: ${now.join(", ") || "none"}` : "All three" };
    });

    await c.check("Sections Stats, Info, Connections", async () => {
      const have = [];
      for (const h of ["Stats", "Info", "Connections"]) if (await panel(page).getByRole("heading", { name: h, exact: true }).isVisible().catch(() => false)) have.push(h);
      return { pass: have.length === 3, detail: `Sections: ${have.join(", ")}` };
    });

    await c.check("Connections: Outgoing links, Attachments, Jira work item", async () => {
      const t = (await panel(page).innerText()).split("Connections")[1] ?? "";
      const want = ["Outgoing links", "Attachments", "Jira work item"];
      const missing = want.filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: `Connections text: ${t.replace(/\s+/g, " ").trim().slice(0, 120)}${missing.length ? `. Missing: ${missing.join(", ")}` : ""}` };
    });

    await c.check("Jira work item row shows a count and opens a list (arrow)", async () => {
      const t = (await jiraRow(page).innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      const n = Number(/(\d+)/.exec(t)?.[1] ?? 0);
      return { pass: n >= 1, detail: t ? `Row: ${t}` : "No Jira work item row" };
    });
  },
});
