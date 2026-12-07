// Lesson:  AUC-550 - What is a workflow in Jira
//          https://community.atlassian.com/learning/lesson/what-is-a-workflow-in-jira
// Image:   #1 (Space settings > Workflows, "View as diagram" dialog showing the diagram of the content management workflow of the Marketing Content space; nothing is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14A6V.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14A6V'
// Opens Space settings > Workflows of Marketing Content (MC) and the diagram link of the workflow row. Read only: Add workflow,
// Switch scheme, Edit workflow and Remove workflow are not clicked; the diagram is only viewed.
// Same space and workflow as the lesson.

import { runRecipe } from "../lib/recipe";
import { jadminTweaks } from "../lib/b3-jadmin";
import { checkDiagramFrame, checkDiagramStatuses, diagramDialog, diagramNode, openWorkflowDiagram, safeText } from "../lib/b4-jadmin";

const KEY = "MC";
const WORKFLOW = "MC: Content Management Workflow v2";
const STATUSES = ["To Do", "Planning", "Ready for review", "In review", "Accepted", "Complete"];

runRecipe({
  file: "AUC-550-1",
  assetId: "AT14A6V",
  title: "AUC-550 #1 - Content workflow diagram",
  product: "jira",

  async navigate(page, s) {
    await openWorkflowDiagram(page, s, KEY, WORKFLOW);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jadminTweaks(page, s);

  },

  async checks(page, c) {
    const dlg = diagramDialog(page, WORKFLOW);
    await checkDiagramFrame(c, page, dlg, WORKFLOW);
    await checkDiagramStatuses(c, dlg, STATUSES);
    await c.check("Transitions drawn from START (diagram lists them for screen readers)", async () => {
      // Transition lines are drawn without labels: check the dialog lists transitions for the screen reader
      const t = await safeText(dlg);
      const created = /Start - transition from here once created/.test(t);
      return { pass: created, detail: created ? "Start transition present" : "No transition descriptions found" };
    });
  },
});
