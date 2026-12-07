// Lesson:  AUC-497 - Work with Rovo Agents
//          https://community.atlassian.com/learning/lesson/work-with-rovo-agents
// Image:   #3, Decision Director agent in the Rovo chat panel on a Confluence page (conversation starters outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/s1mk14amc5smihc48hk7mcuj7655s0wd.png
// Recipe:  public.screenshot_recipes where asset_id = 's1mk14amc5smihc48hk7mcuj7655s0wd'
// Stand-in: the lesson uses a Marketing "Premortem Analysis" page; the recipe uses the SyncUp "Engineering onboarding
// guide" (ROVO_PAGE). A new chat with the agent is opened from View all agents; nothing is sent to the agent.

import { runRecipe, Blocked } from "../lib/recipe";
import { ROVO_PAGE } from "../lib/confluence";
import { fakePeopleLinks } from "../lib/b3-conf";
import { agentsDialog, chatHeader, chatPanel, fakeGreeting, keepAgentIcons, openAgentsDialog, openRovoChat, starters } from "../lib/rovo";
import { openSitePath, texts } from "../lib/b4-cadmin";
import { anonymize, FAKE_PEOPLE, fakeProfileNames, fakeSignedInUser, renameOrg, spotlight } from "../lib/tweaks";

const AGENT = "Decision director";

runRecipe({
  file: "AUC-497-3",
  assetId: "s1mk14amc5smihc48hk7mcuj7655s0wd",
  title: "AUC-497 #3 - Agent conversation starters in Confluence",
  product: "confluence",

  async navigate(page, s) {
    await openSitePath(page, s, `/wiki/spaces/${ROVO_PAGE.space}/pages/${ROVO_PAGE.id}`, page.locator('[data-testid="title-text"]').first(), `page ${ROVO_PAGE.id}`);
    await openRovoChat(page);
    // Like chatWithAgent() (lib/rovo.ts), but the agent's name is matched without case ("Decision director")
    await openAgentsDialog(page);
    const dialog = page.locator(agentsDialog);
    // Search from the All agents tab when there is one (its name can differ by app)
    const allTab = dialog.getByRole("tab", { name: /All agents/i });
    if (await allTab.count()) await allTab.first().click({ timeout: 15_000 });
    const box = dialog.locator('input[aria-label="Search agents"]:visible, input[type="search"]:visible').first();
    if (!(await box.isVisible())) await dialog.locator('input[aria-label="Search agents"]').first().locator("xpath=..").click({ force: true });
    await box.fill("Decision");
    const card = dialog.locator('[data-testid^="browse-agent--"][aria-label]').filter({ hasText: /decision director/i }).first();
    if (!(await card.waitFor({ timeout: 30_000 }).then(() => true, () => false))) {
      const found = await texts(dialog.locator('[data-testid^="browse-agent--"][aria-label]').locator("h3, h2, strong"));
      throw new Blocked(`Agent "${AGENT}" is not available on the test site (search found: ${found.slice(0, 5).join(", ") || "nothing"})`);
    }
    await card.click();
    await dialog.waitFor({ state: "hidden", timeout: 15_000 }).catch(() => {});
    await page.locator('[data-testid="agent-title-pressable"]').filter({ hasText: /decision director/i }).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(2_000);
    await starters(page).first().waitFor({ timeout: 30_000 });
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeSignedInUser(page, FAKE_PEOPLE[5]);
    await fakeGreeting(page, FAKE_PEOPLE[5].split(" ")[0]);
    await fakePeopleLinks(page);
    await fakeProfileNames(page);
    await keepAgentIcons(page);
    await anonymize(page, "AU", FAKE_PEOPLE);
    await spotlight(page, starters(page), { markers: false });
  },

  // The page body and the page tree are space data
  mask: (page) => [page.locator('[data-testid="pageContentRendererTestId"]'), page.locator("#side-navigation"), page.locator('[data-testid="top-nav-notifications-button"]')],

  async checks(page, c) {
    await c.check(`Chat header shows the agent '${AGENT}' with back, menu, new chat, expand, more and close`, async () => {
      const t = await page.locator(chatHeader).innerText();
      const buttons = await page.locator(chatHeader).getByRole("button").count();
      const pass = t.toLowerCase().includes(AGENT.toLowerCase()) && buttons >= 5;
      return { pass, detail: `Agent name ${pass || t.toLowerCase().includes(AGENT.toLowerCase()) ? "shown" : "missing"}; ${buttons} header buttons` };
    });

    await c.check("Agent intro: name and description under the icon", async () => {
      const name = await page.locator(chatPanel).getByText(new RegExp(`^${AGENT}$`, "i")).nth(1).isVisible().catch(() => false);
      const desc = await page.locator(chatPanel).getByText(/communicate your decisions/i).first().isVisible().catch(() => false);
      return { pass: name && desc, detail: `Name ${name ? "shown" : "missing"}; description ${desc ? "shown" : "changed or missing"}` };
    });

    await c.check("Three conversation starters (review a DACI, find relevant pages, Jira projects)", async () => {
      const list = (await starters(page).allInnerTexts()).map((t) => t.trim());
      const want = [/Review this DACI/i, /Find relevant pages/i, /What Jira (projects|spaces)/i];
      const hits = want.filter((re) => list.some((t) => re.test(t))).length;
      return { pass: list.length === 3 && hits === 3, detail: `${list.length} starters, ${hits} of 3 match the lesson: ${list.join(" | ")}` };
    });

    await c.check("Prompt box: 'Write a prompt, @someone, or use / for actions'", async () => {
      const box = await page.locator(chatPanel).getByText(/Write a prompt, @someone, or use \/ for actions/).first().isVisible();
      return { pass: box, detail: box ? "Same placeholder" : "Placeholder changed" };
    });
  },
});
