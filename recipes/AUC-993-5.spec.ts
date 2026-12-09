// Lesson:  AUC-993 - Create relationships between object types in Assets
//          https://community.atlassian.com/learning/lesson/create-relationships-between-object-types-in-assets
// Image:   #5 (People object page: Details with the Organization reference attribute outlined, Linked objects panel with
//          Outbound references (Organization outlined) and Inbound references, Linked work items)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/1n7xv5tkpdsvh31q2877te35hmnou453.png
// Recipe:  public.screenshot_recipes where asset_id = '1n7xv5tkpdsvh31q2877te35hmnou453'
// Opens the People object A_PEOP-3 (named after a site account; shown as a fake name, display only). Outlines the
// Linked objects panel's references (heading and reference rows).
// Test data (learning-cuoe, 9 Dec 2026): outbound references Department (Marketing), Cost center (Marketing); inbound
// references from the laptop A_HA-27 and the Apple Studio Display (Primary user), the Marketing department (Head of
// department) and cost center (Financial owner), and the people A_PEOP-7 and A_PEOP-8 (Manager).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, openAndWait, PEOPLE_OBJECT, textOf } from "../lib/b3-jsm";
import { spotlightAreas } from "../lib/tweaks";
import { assetsTweaks, moreTime } from "../lib/b4-assets";

const panel = (page: Page) => mainArea(page).locator("section, div").filter({ has: page.getByText("Linked objects", { exact: true }) }).filter({ hasText: /references/ }).last();

runRecipe({
  file: "AUC-993-5",
  assetId: "1n7xv5tkpdsvh31q2877te35hmnou453",
  title: "AUC-993 #5 - Person object with linked objects",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openAndWait(page, s, `/jira/assets/object/${PEOPLE_OBJECT.id}`, (p) => p.getByText("Linked objects"));
  },

  async tweak(page, s) {
    await assetsTweaks(page, s);
    // The references block: from the "... references" heading to the last reference row
    const head = page.getByText(/^(In|Out)bound references/).first();
    const rows = panel(page).getByText(/^(Assigned to|Owned by|Managed by|Organization|Department)/);
    if (await head.isVisible().catch(() => false)) {
      const parts = [head];
      if (await rows.last().isVisible().catch(() => false)) parts.push(rows.last().locator("xpath=ancestor::*[.//button or .//a][1]"));
      await spotlightAreas(page, [parts]);
    }
  },

  mask: (page) => [page.getByText(/\b\d{4}, \d{1,2}:\d{2}/)],

  async checks(page, c) {
    await checkTexts(c, "Breadcrumbs Assets / Schemas / People and the object key", page, ["Schemas", "People", PEOPLE_OBJECT.key], mainArea(page));
    await c.check("Tabs: Overview (Details), Linked work, Activity", async () => {
      const missing: string[] = [];
      for (const t of ["Linked work", "Activity"]) if (!(await page.getByRole("tab", { name: t }).first().isVisible().catch(() => false))) missing.push(t);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (the lesson shows Details and Activity)` : "All present (UI change: the lesson shows Details / Activity)" };
    });
    await checkTexts(c, "Details: Name, Department (reference attribute)", page, ["Name", "Department"], mainArea(page));
    await checkTexts(c, "Linked objects panel with Object graph button", page, ["Linked objects", "Object graph"], mainArea(page));
    await c.check("Outbound references (Organization, Department...)", async () => {
      const text = await textOf(mainArea(page));
      const out = text.includes("Outbound references");
      return { pass: out, detail: out ? "Present" : `Test data: the object has ${text.includes("Inbound references") ? "only inbound references" : "no references"}; its reference attributes are empty` };
    });
    await c.check("Inbound references", async () => {
      const text = await textOf(mainArea(page));
      const v = text.includes("Inbound references");
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
