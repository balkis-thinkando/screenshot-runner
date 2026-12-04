// Lesson:  AUC-18940 - Set up Jira Service Management virtual agent AI
//          https://community.atlassian.com/learning/lesson/set-up-jira-service-management-virtual-agent-ai
// Image:   #4 (IT Support space settings > Virtual service agent > AI answers: "Atlassian Intelligence answers" page with
//          intro and the "Atlassian Intelligence answers" switch (off) and its description; the AI answers sidebar item and
//          the switch block outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/6xye4od10itq7n625h714gf75q44q167.png
// Recipe:  public.screenshot_recipes where asset_id = '6xye4od10itq7n625h714gf75q44q167'
// Opens IT Support (ITS) space settings > Virtual service agent > AI answers. The switch is never clicked.
// Needs test data (Dec 2026): ITS has no linked knowledge base, so the page shows "Fast self-service with the power of
// AI" and "Link knowledge base spaces" instead of the switch. Linking a space would be a change.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, sidebarItem } from "../lib/b3-jsm";
import { aiAnswersSwitch, areaRect, checkSwitch, expandSidebar, openAiAnswers, outlineRects, settingsTweaks } from "../lib/b4-jsm";

const block = (page: Page) => [aiAnswersSwitch(page), mainArea(page).getByText(/Allow the virtual service agent to search/).first()];

runRecipe({
  file: "AUC-18940-4",
  assetId: "6xye4od10itq7n625h714gf75q44q167",
  title: "AUC-18940 #4 - AI answers switch for the virtual service agent",
  product: "jira",

  async navigate(page, s) {
    await openAiAnswers(page, s);
    // The lesson's sidebar shows Channels & self service > Virtual service agent expanded
    await expandSidebar(page, ["Channels & self service", "Virtual service agent"]);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    const sw = await areaRect(block(page));
    const fallback = sw ? null : await areaRect([mainArea(page).getByRole("button", { name: /Link knowledge base/ }).or(mainArea(page).getByRole("link", { name: /Link knowledge base/ })).first()]);
    await outlineRects(page, [await areaRect([sidebarItem(page, "AI answers")]), sw ?? fallback], { pad: 6 });
  },

  async checks(page, c) {
    await checkTexts(c, "Heading 'Atlassian Intelligence answers' and intro about the knowledge base", page, ["Atlassian Intelligence answers", "knowledge base"], mainArea(page));
    await checkTexts(c, "Sidebar: Virtual service agent > Performance, AI answers, Intents, Standard flows, Conversations, Settings, Test mode", page, ["Virtual service agent", "Performance", "AI answers", "Intents", "Standard flows", "Conversations", "Settings"]);
    await checkSwitch(c, "'Atlassian Intelligence answers' switch", mainArea(page), /Atlassian Intelligence answers/, false);
    await c.check("Switch description 'Allow the virtual service agent to search your connected knowledge base...'", async () => {
      const v = await mainArea(page).getByText(/Allow the virtual service agent to search/).first().isVisible().catch(() => false);
      const empty = await mainArea(page).getByText(/Link knowledge base spaces/).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : empty ? "Test data: no knowledge base linked to ITS, the page shows 'Link knowledge base spaces'" : "Missing" };
    });
  },
});
