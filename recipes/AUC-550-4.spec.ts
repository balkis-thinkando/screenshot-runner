// Lesson:  AUC-550 - What is a workflow in Jira
//          https://community.atlassian.com/learning/lesson/what-is-a-workflow-in-jira
// Image:   #4 (Space settings > Workflows, "View as diagram" dialog showing the default workflow of the Sales business space, each status with an 'Any' transition; the diagram area is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14A64.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14A64'
// Opens Space settings > Workflows of Sales (SALES) and the diagram link of the workflow row. Read only: Add workflow,
// Switch scheme, Edit workflow and Remove workflow are not clicked; the diagram is only viewed.
// Same space and workflow as the lesson.

import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { jadminTweaks } from "../lib/b3-jadmin";
import { checkDiagramFrame, checkDiagramStatuses, diagramBoxes, diagramDialog, openWorkflowDiagram } from "../lib/b4-jadmin";

const KEY = "SALES";
const WORKFLOW = "SALES: Blank project default workflow";
const STATUSES = ["To Do", "In Progress", "Done"];

runRecipe({
  file: "AUC-550-4",
  assetId: "AT14A64",
  title: "AUC-550 #4 - Default workflow with Any transitions",
  product: "jira",

  async navigate(page, s) {
    await openWorkflowDiagram(page, s, KEY, WORKFLOW);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jadminTweaks(page, s);
    // The lesson outlines the drawn workflow (START node, status boxes and transition badges)
    const dlg = diagramDialog(page, WORKFLOW);
    const boxes = await diagramBoxes(page, dlg, ["Start", ...STATUSES]);
    await spotlight(page, boxes.reduce((a, b) => a.or(b)).or(dlg.getByText(/^\s*Any\s*$/)), { markers: false });
  },

  async checks(page, c) {
    const dlg = diagramDialog(page, WORKFLOW);
    await checkDiagramFrame(c, page, dlg, WORKFLOW);
    await checkDiagramStatuses(c, dlg, STATUSES);
    await c.check("An 'Any' transition badge on each status (To Do, In Progress, Done)", async () => {
      const any = await dlg.getByText(/^\s*Any\s*$/).count();
      return { pass: any >= 3, detail: `'Any' badges: ${any}` };
    });
  },
});
