// Lesson:  AUC-550 - What is a workflow in Jira
//          https://community.atlassian.com/learning/lesson/what-is-a-workflow-in-jira
// Image:   #3 (Space settings > Workflows, "View as diagram" dialog showing a To Do / In Progress / Done workflow of a software space; the diagram area is outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14A79.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14A79'
// Opens Space settings > Workflows of Platform Development (PLAT) and the diagram link of the workflow row. Read only: Add workflow,
// Switch scheme, Edit workflow and Remove workflow are not clicked; the diagram is only viewed.
// Stand-in: the lesson shows 'FIN: Project Management Workflow' (To Do, In Progress, Done joined by transitions), which no space on the test site uses (the only copy, 'TEST: Project Management Workflow', is in no space's scheme). The PLAT simplified workflow has the same three statuses but 'Any' (global) transitions, so the transitions check fails until a space uses a project management workflow (test data).

import { runRecipe } from "../lib/recipe";
import { spotlight } from "../lib/tweaks";
import { jadminTweaks } from "../lib/b3-jadmin";
import { checkDiagramFrame, checkDiagramStatuses, diagramBoxes, diagramDialog, openWorkflowDiagram } from "../lib/b4-jadmin";

const KEY = "PLAT";
const WORKFLOW = "Software Simplified Workflow for Project PLAT";
const STATUSES = ["To Do", "In Progress", "Done"];

runRecipe({
  file: "AUC-550-3",
  assetId: "AT14A79",
  title: "AUC-550 #3 - Project workflow diagram",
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
    await spotlight(page, boxes.reduce((a, b) => a.or(b)), { markers: false });
  },

  async checks(page, c) {
    const dlg = diagramDialog(page, WORKFLOW);
    await checkDiagramFrame(c, page, dlg, WORKFLOW);
    await checkDiagramStatuses(c, dlg, STATUSES);
    await c.check("Transitions drawn between statuses (no 'Any' global transitions)", async () => {
      const any = await dlg.getByText(/^\s*Any\s*$/).count();
      return { pass: any === 0, detail: any ? `Stand-in shows ${any} 'Any' transitions (test data: no space uses a project management workflow)` : "No global transitions" };
    });
  },
});
