// Lesson:  AUC-13858 - Configure work types, fields, and layouts in team-managed spaces
//          https://community.atlassian.com/learning/lesson/configure-work-types-fields-and-layouts-in-team-managed-projects
// Image:   #2 (work item EO-4 "Continuous improvements" open over the Employee Onboarding board; the Description
//          section and the Details panel are outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14D1O.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14D1O'
// Opens EO-4, the lesson's work item, over the Employee Onboarding board and outlines the Description section and
// the Details panel. Nothing is edited. People get fake names.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { spotlightAreas } from "../lib/tweaks";
import { jiraPeopleTweaks } from "../lib/b2-jira";
import { hidePromos } from "../lib/b3-jreports";
import { fakeBoardAvatars } from "../lib/b3-jboards";
import { EO_BOARD, itemModal, itemModalChecks, openItemOverBoard } from "../lib/b4-jspaces";

/** The Description heading down to the quick-add icons under it. */
const description = (page: Page) => itemModal(page).getByRole("heading", { name: "Description", exact: true }).first();
const descriptionBody = (page: Page) => itemModal(page).locator('[data-testid="issue.views.field.rich-text.description"]').first();
/** The Details panel: from the Details/Automation tabs to the field list. */
const detailsPanel = (page: Page) =>
  itemModal(page).getByText("Automation", { exact: true }).first().locator("xpath=ancestor::*[.//*[normalize-space(text())='Reporter']][1]");

runRecipe({
  file: "AUC-13858-2",
  assetId: "AT14D1O",
  title: "AUC-13858 #2 - Description and Details areas",
  product: "jira",

  async navigate(page, s) {
    await openItemOverBoard(page, s, EO_BOARD, "EO-4", "Continuous improvements");
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await hidePromos(page);
    await jiraPeopleTweaks(page, s);
    await fakeBoardAvatars(page);
    await spotlightAreas(page, [[description(page), descriptionBody(page)], detailsPanel(page)]);
  },

  async checks(page, c) {
    await itemModalChecks(page, c, "EO-4", "Continuous improvements", "EO-1");
  },
});
