// Lesson:  AUC-497 - Work with Rovo Agents
//          https://community.atlassian.com/learning/lesson/work-with-rovo-agents
// Image:   #4, "Agents for every team" with an agent card's More actions menu open (buttons and menu outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12DO7D.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12DO7D'
// Opened from Ask Rovo > View all agents on Jira home. The menu is only opened: nothing in it is clicked. The test
// account is an org admin, so the menu can also show Verify, Edit and Delete agent, which learners don't see.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { openSignedIn } from "../lib/jira";
import { agentsDialog, fakeGreeting, keepAgentIcons, openAgentsDialog, openRovoChat } from "../lib/rovo";
import { fakeAgentCreators, slowTest, texts } from "../lib/b4-cadmin";
import { anonymize, fakeProfileNames, FAKE_PEOPLE, renameOrg, spotlightAreas } from "../lib/tweaks";

const cards = (page: Page) => page.locator(`${agentsDialog} [data-testid^="browse-agent--"][aria-label]`);
const menu = (page: Page) => page.getByRole("menu").last();
let cardName = "";

runRecipe({
  file: "AUC-497-4",
  assetId: "AT12DO7D",
  title: "AUC-497 #4 - Agent card More actions menu",
  product: "jira",

  async navigate(page, s) {
    slowTest();
    // The sign-in redirect is slow at times: one more try before giving up
    await openSignedIn(page, s, "/jira/for-you").catch(() => openSignedIn(page, s, "/jira/for-you"));
    await openRovoChat(page);
    await openAgentsDialog(page);
    // As in the lesson: the second recommended agent
    const n = await cards(page).count();
    cardName = (await cards(page).nth(n > 1 ? 1 : 0).getAttribute("aria-label")) ?? "";
    await page.locator(agentsDialog).getByRole("button", { name: `More actions for ${cardName}` }).first().click();
    await menu(page).getByText("Duplicate agent").waitFor({ timeout: 15_000 });
    await page.waitForTimeout(800);
  },

  async tweak(page, s) {
    await page.mouse.move(1279, 799);
    await renameOrg(page, s.test_org, s.display_org_name);
    await fakeGreeting(page, FAKE_PEOPLE[5].split(" ")[0]);
    await keepAgentIcons(page);
    await fakeAgentCreators(page, FAKE_PEOPLE.slice(6));
    await fakeProfileNames(page);
    await anonymize(page, "AU", FAKE_PEOPLE);
    const more = page.locator(agentsDialog).getByRole("button", { name: `More actions for ${cardName}` }).first();
    await spotlightAreas(page, [[more.locator("xpath=.."), menu(page)]]);
  },

  // Which agents are recommended depends on the account
  mask: (page) => [cards(page)],

  async checks(page, c) {
    await c.check("Dialog 'Agents for every team' with tabs Recommended, Your agents, Verified, Templates, All agents", async () => {
      const h = await page.locator(agentsDialog).getByText("Agents for every team", { exact: true }).isVisible();
      const tabs = await texts(page.locator(agentsDialog).getByRole("tab"));
      const pass = h && JSON.stringify(tabs) === JSON.stringify(["Recommended", "Your agents", "Verified", "Templates", "All agents"]);
      return { pass, detail: `Title ${h ? "present" : "missing"}; tabs: ${tabs.join(", ")}` };
    });

    await c.check("Search box and Create agent button", async () => {
      const search = await page.locator(`${agentsDialog} input:visible, ${agentsDialog} [aria-label*="Search" i]:visible`).first().isVisible();
      const create = await page.locator(`${agentsDialog} button`, { hasText: /^Create agent$/ }).first().isVisible();
      return { pass: search && create, detail: `Search ${search ? "present" : "missing"}; Create agent ${create ? "present" : "missing"}` };
    });

    await c.check("Section 'Recommended agents' with agent cards", async () => {
      const heading = await page.locator(agentsDialog).locator(':text-is("Recommended agents"):visible').first().isVisible();
      const headings = await texts(page.locator(agentsDialog).locator("h2, h3"));
      const n = await cards(page).count();
      return { pass: heading && n > 0, detail: `Heading ${heading ? "present" : `missing (sections now: ${headings.slice(0, 4).join(", ")})`}; ${n} cards` };
    });

    await c.check("Card shows Chat, More actions and Star buttons", async () => {
      const row = page.locator(agentsDialog).getByRole("button", { name: `More actions for ${cardName}` }).first().locator("xpath=..");
      const n = await row.getByRole("button").count();
      return { pass: n >= 3, detail: `${n} buttons next to More actions` };
    });

    await c.check("Menu: View agent profile, Chat with agent, Add to starred, Copy link, Duplicate agent", async () => {
      const items = await texts(menu(page).locator('[role="menuitem"], button, a'));
      const want = ["View agent profile", "Chat with agent", "Add to starred", "Copy link", "Duplicate agent"];
      // "Remove from starred" when the test account starred that agent (account state, not a UI change)
      const miss = want.filter((t) => !items.includes(t) && !(t === "Add to starred" && items.includes("Remove from starred")));
      return { pass: !miss.length, detail: `Items: ${items.join(", ")}${miss.length ? `; missing: ${miss.join(", ")}` : ""}` };
    });
  },
});
