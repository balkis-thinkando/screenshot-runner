// Lesson:  AUC-550 - What is a workflow in Jira
//          https://community.atlassian.com/learning/lesson/what-is-a-workflow-in-jira
// Image:   #2 (Space settings > Workflows, "View as diagram" dialog showing the diagram of the classic 'jira' workflow used by the IT Support service space; the five status boxes are outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q3X.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q3X'
// Opens Space settings > Workflows of IT Support (ITS) and the diagram link of the workflow row. Read only: Add workflow,
// Switch scheme, Edit workflow and Remove workflow are not clicked; the diagram is only viewed.
// Same workflow as the lesson (the row 'Jira Workflow (jira)').

import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { jadminTweaks } from "../lib/b3-jadmin";
import { checkDiagramFrame, checkDiagramStatuses, diagramBoxes, diagramDialog, openWorkflowDiagram } from "../lib/b4-jadmin";

const KEY = "ITS";
const WORKFLOW = "jira";
const STATUSES = ["Open", "In Progress", "Resolved", "Closed", "Reopened"];

runRecipe({
  file: "AUC-550-2",
  assetId: "AT14Q3X",
  title: "AUC-550 #2 - Jira workflow statuses",
  product: "jira",

  async navigate(page, s) {
    await openWorkflowDiagram(page, s, KEY, WORKFLOW, "Jira Workflow (jira)");
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jadminTweaks(page, s);
    // The lesson outlines each status box
    const dlg = diagramDialog(page, WORKFLOW);
    await spotlightAreas(page, await diagramBoxes(page, dlg, STATUSES));
  },

  async checks(page, c) {
    const dlg = diagramDialog(page, WORKFLOW);
    await checkDiagramFrame(c, page, dlg, WORKFLOW);
    await checkDiagramStatuses(c, dlg, STATUSES);
  },
});
