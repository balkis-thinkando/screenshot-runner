// Lesson:  AUC-1512 - Troubleshoot and audit a Confluence site
//          https://community.atlassian.com/learning/lesson/troubleshoot-and-audit-a-confluence-site
// Image:   #2, Audit log page (page and the Audit log sidebar link outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/71121805oa2w4jbn5ab23401t433736e.png
// Recipe:  public.screenshot_recipes where asset_id = '71121805oa2w4jbn5ab23401t433736e'
// The audit log lists real people, account IDs and IP addresses: the people become fake names (the same name for
// the same person), account IDs and IP addresses become placeholders, and the rows are masked. Export and Settings
// are never clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { adminLink, hideRolesBanners, openSitePath, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, renameOrg, spotlightAreas } from "../lib/tweaks";

// This older admin page does not render inside #AkMainContent
const main = (page: Page) => page.locator("body");
const title = (page: Page) => page.locator("h1:visible, h2:visible").filter({ hasText: /^\s*Audit log\s*$/i }).first();
const rows = (page: Page) => main(page).locator("table:visible tbody tr");

/** Fake names in the actor column, and placeholders for account IDs and IP addresses anywhere in the table. */
async function scrubLog(page: Page, people: string[]) {
  await main(page).locator("table:visible").first().evaluate((table, people) => {
    const heads = Array.from(table.querySelectorAll("thead th")).map((th) => (th as HTMLElement).innerText.trim());
    const col = heads.findIndex((h) => /^(Actor|User)$/.test(h));
    const map = new Map<string, string>();
    const keep = /^(System|Unavailable|Atlassian app|Anonymous|Confluence|Jira)$/;
    if (col >= 0) {
      for (const row of Array.from(table.querySelectorAll("tbody tr"))) {
        const cell = row.children[col] as HTMLElement | undefined;
        if (!cell) continue;
        const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const real = n.nodeValue?.trim();
          if (!real || keep.test(real) || /^[\d.:]+$/.test(real)) continue;
          if (!map.has(real)) map.set(real, people[map.size % people.length]);
          n.nodeValue = map.get(real)!;
        }
      }
    }
    const walker = document.createTreeWalker(table, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      let v = n.nodeValue ?? "";
      for (const [real, fake] of map) v = v.replaceAll(real, fake);
      v = v.replace(/\b\d{6}:[0-9a-f-]{36}\b|\b[0-9a-f]{24}\b/g, "user-id").replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, "192.0.2.10");
      if (v !== n.nodeValue) n.nodeValue = v;
    }
  }, people);
}

runRecipe({
  file: "AUC-1512-2",
  assetId: "71121805oa2w4jbn5ab23401t433736e",
  title: "AUC-1512 #2 - Audit log",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, "/wiki/admin/auditlogging.action", title(page), "Audit log");
    await rows(page).first().waitFor({ timeout: 45_000 });
    await page.waitForTimeout(1_500);
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await hideRolesBanners(page);
    await scrubLog(page, FAKE_PEOPLE);
    await renameOrg(page, s.test_org, s.display_org_name);
    await anonymize(page, "AU", FAKE_PEOPLE);
    await spotlightAreas(page, [adminLink(page, "auditlog"), [title(page), main(page).locator("table:visible").first()]]);
  },

  // The events change all the time
  mask: (page) => [rows(page), main(page).getByText(/^Showing \d+ activities$/), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check("Title 'Audit Log' with its description", async () => {
      const t = (await title(page).innerText()).trim();
      const d = await main(page).getByText(/The audit log gives you a history of changes to your Confluence site/).first().isVisible();
      return { pass: t === "Audit Log" && d, detail: `"${t}"; description ${d ? "present" : "missing"}` };
    });

    await c.check("Filter by keyword box and 'Filter by Time' as in the lesson", async () => {
      const kw = await main(page).getByPlaceholder("Filter by keyword").isVisible().catch(() => false);
      const time = await main(page).getByText(/Filter by Time/).first().isVisible();
      const now = await texts(main(page).getByRole("button"));
      return { pass: kw && time, detail: kw && time ? "Present" : `Not found. Controls now: ${now.slice(0, 12).join(", ")}` };
    });

    await c.check("Export and Settings actions", async () => {
      const exp = await page.locator(':text-is("Export"):visible').first().isVisible().catch(() => false);
      const set = await page.locator(':text-is("Settings"):visible').first().isVisible().catch(() => false);
      return { pass: exp && set, detail: `Export ${exp ? "present" : "missing"}; Settings ${set ? "present" : "missing"}` };
    });

    await c.check("Table columns: Time, User, Event type, Change, Item affected, Actions", async () => {
      const heads = await texts(main(page).locator("table:visible thead th"));
      const want = ["Time", "User", "Event type", "Change", "Item affected", "Actions"];
      return { pass: JSON.stringify(heads) === JSON.stringify(want), detail: `Now: ${heads.join(", ")}` };
    });

    await c.check("Audit log is selected in the sidebar, under Monitoring after Mission control", async () => {
      const current = await adminLink(page, "auditlog").getAttribute("aria-current");
      const labels = await texts(page.locator('[data-testid="app-navigation-admin-container"] a'));
      const at = labels.indexOf("Audit log");
      return { pass: current === "page" && at > labels.indexOf("Mission control"), detail: `aria-current=${current}; Monitoring now: ${labels.slice(0, at + 1).join(", ")}` };
    });
  },
});
