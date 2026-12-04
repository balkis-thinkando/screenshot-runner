// Lesson:  AUC-650 - Explore Jira Service Management features
//          https://community.atlassian.com/learning/lesson/explore-jira-service-management-features
// Image:   #1 (Engineering Support space settings > Work item types: "ENGS: Jira Service Management Issue Type Scheme"
//          with Actions, table Work Type / Description / Workflow / Field configuration / Screen listing [System]
//          Change, Incident, Post-incident review, Problem, Service request, Service request with approvals, Access;
//          the Work item types sidebar item and the table outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT12GX.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT12GX'
// Opens IT Support (ITS) space settings > Work item types (stand-in: the test account cannot browse ENGS). Nothing
// is edited.

import { Page } from "@playwright/test";
import { settingsTweaks } from "../lib/b4-jsm";
import { runRecipe } from "../lib/recipe";
import { checkTexts, columns, openAndWait, sidebarItem, visibleAreas } from "../lib/b3-jsm";
import { spotlightAreas } from "../lib/tweaks";

const TYPES = ["[System] Change", "[System] Incident", "[System] Post-incident review", "[System] Problem", "[System] Service request", "[System] Service request with approvals"];
const COLS = ["Work Type", "Description", "Workflow", "Field configuration", "Screen"];
const body = (page: Page) => page.locator("body");
/** The work types table (a table, or a grid of rows in newer versions). */
const table = (page: Page) => page.locator("table, [role=table], [role=grid]").filter({ hasText: "[System] Change" }).first();

runRecipe({
  file: "AUC-650-1",
  assetId: "AT12GX",
  title: "AUC-650 #1 - Work item types of a service space",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/plugins/servlet/project-config/ITS/issuetypes", (p) => p.getByText("[System] Change"));
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await spotlightAreas(page, await visibleAreas([sidebarItem(page, "Work item types"), table(page)]));
  },

  async checks(page, c) {
    await checkTexts(c, "Breadcrumbs Spaces / IT Support and title 'Work types'", page, ["IT Support", "Work types"], body(page));
    await checkTexts(c, "Scheme name '<KEY>: Jira Service Management Issue Type Scheme' and Actions", page, ["Jira Service Management Issue Type Scheme", "Actions"], body(page));
    await c.check(`Columns: ${COLS.join(", ")}`, async () => {
      const got = (await columns(page)).length ? await columns(page) : [];
      const missing = COLS.filter((w) => !got.some((g) => g.toLowerCase() === w.toLowerCase()));
      const t = missing.length ? await body(page).innerText() : "";
      const stillMissing = missing.filter((w) => !t.includes(w));
      return { pass: !stillMissing.length, detail: `Columns: ${got.join(", ").slice(0, 200)}${stillMissing.length ? `; missing: ${stillMissing.join(", ")}${t.includes("Field scheme") ? " (UI change: 'Field scheme' column instead)" : ""}` : ""}` };
    });
    await checkTexts(c, `Work types listed: ${TYPES.join(", ")}`, page, TYPES, body(page));
    await checkTexts(c, "Workflows, field configuration and screen schemes linked", page, ["Change Management workflow", "Field Configuration", "Screen Scheme"], body(page));
  },
});
