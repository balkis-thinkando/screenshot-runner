// Lesson:  AUC-498 - Create custom Rovo Agents
//          https://community.atlassian.com/learning/lesson/create-custom-rovo-agents
// Image:   #5, Rovo Studio Tools page (browse tools; no annotations)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12PC1X.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12PC1X'
// File name: AUC-498-5.spec.ts already holds the earlier #5 image (Add skills dialog), so this one is AUC-498-5b.
// Opens Studio and selects Tools in its sidebar. No tool is selected and Add is never clicked.

import { Page } from "@playwright/test";
import { runRecipe, Blocked } from "../lib/recipe";
import { keepStudioAgentIcons, studioNavLabels } from "../lib/studio";
import { slowTest, texts } from "../lib/b4-cadmin";
import { anonymize, fakeSignedInUser, FAKE_PEOPLE } from "../lib/tweaks";

const nav = (page: Page) => page.locator('nav[aria-label="Sidebar"]');
const searchBox = (page: Page) => page.getByPlaceholder("Search for a tool you want to use");

runRecipe({
  file: "AUC-498-5b",
  assetId: "AT12PC1X",
  title: "AUC-498 #5 - Studio Tools page",
  product: "confluence",

  async navigate(page, s) {
    slowTest();
    const cloudId = (await (await page.request.get(`${s.test_site}/_edge/tenant_info`)).json()).cloudId as string;
    const url = `https://studio.atlassian.com/s/${cloudId}/`;
    await page.goto(`https://id.atlassian.com/login?continue=${encodeURIComponent(url)}`, { waitUntil: "commit" });
    await page.waitForURL((u) => u.hostname === "studio.atlassian.com", { timeout: 60_000, waitUntil: "commit" }).catch(() => {});
    if (new URL(page.url()).hostname !== "studio.atlassian.com") throw new Blocked("Session expired: stopped at Atlassian sign-in");
    await nav(page).waitFor({ timeout: 90_000 });
    await nav(page).getByRole("link", { name: "Tools", exact: true }).click();
    await page.locator("h1, h2").filter({ hasText: /^\s*Tools\s*$/ }).first().waitFor({ timeout: 60_000 });
    await searchBox(page).waitFor({ timeout: 30_000 });
    await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
    await page.waitForTimeout(2_500); // tool cards and app icons load after the page
  },

  async tweak(page) {
    await page.mouse.move(1279, 799);
    await keepStudioAgentIcons(page);
    await fakeSignedInUser(page, FAKE_PEOPLE[4]);
    await anonymize(page, "ER", FAKE_PEOPLE);
  },

  // The list of apps and tools grows as Atlassian adds them
  mask: (page) => [page.getByRole("button").filter({ hasText: /^Add |^APD / })],

  async checks(page, c) {
    await c.check("Studio sidebar: For you; Browse: Insights, Tools, Templates; Build: Apps, Agents, Skills, Automation", async () => {
      const labels = (await studioNavLabels(page)).map((l) => l.replace(/\s*(New|Beta)$/, ""));
      const want = ["For you", "Insights", "Tools", "Templates", "Apps", "Agents", "Skills", "Automation"];
      const got = labels.filter((l) => want.includes(l));
      return { pass: JSON.stringify(got) === JSON.stringify(want), detail: `Now: ${labels.join(", ")}` };
    });

    await c.check("Tools is the selected sidebar item", async () => {
      const cur = await nav(page).getByRole("link", { name: "Tools", exact: true }).getAttribute("aria-current");
      return { pass: cur === "page", detail: `aria-current=${cur}` };
    });

    await c.check("Title 'Tools' and 'Browse available tools, or add them directly to a new agent.'", async () => {
      const d = await page.getByText("Browse available tools, or add them directly to a new agent.").first().isVisible();
      return { pass: d, detail: d ? "Same text" : "Description changed or missing" };
    });

    await c.check("Left list: All tools, then 'Atlassian apps' with Jira, Confluence, Jira Service Management", async () => {
      const all = await page.getByText("All tools", { exact: true }).first().isVisible();
      const group = await page.getByText("Atlassian apps", { exact: true }).first().isVisible();
      const apps = await texts(page.getByText(/^(Jira|Confluence|Jira Service Management)$/));
      const pass = all && group && ["Jira", "Confluence", "Jira Service Management"].every((a) => apps.includes(a));
      return { pass, detail: `All tools ${all}; Atlassian apps ${group}; apps found: ${Array.from(new Set(apps)).join(", ")}` };
    });

    await c.check("Search box 'Search for a tool you want to use' above a grid of tool cards", async () => {
      const box = await searchBox(page).boundingBox();
      const cards = await page.getByText(/^Add comment/).count();
      return { pass: !!box && cards > 0, detail: `Search ${box ? "present" : "missing"}; ${cards} 'Add comment...' cards` };
    });

    await c.check("Footer: '0 tools, 0 MCP servers selected' with Cancel and a disabled Add", async () => {
      const count = await page.getByText(/^0 tools, 0 MCP servers selected$/).first().isVisible();
      const cancel = await page.getByRole("button", { name: "Cancel", exact: true }).isVisible();
      const add = page.getByRole("button", { name: "Add", exact: true });
      const disabled = (await add.isVisible()) && (await add.isDisabled());
      return { pass: count && cancel && disabled, detail: `Count text ${count}; Cancel ${cancel}; Add disabled ${disabled}` };
    });
  },
});
