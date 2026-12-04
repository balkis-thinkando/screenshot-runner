// Lesson:  AUC-994 - Find your assets with AQL
//          https://community.atlassian.com/learning/lesson/find-jira-service-management-assets-aql
// Image:   #1 (People schema, People object type, object table; the Filter popup on the Advanced AQL tab with
//          "Office"!= "Amsterdam office" ORDER BY Name ASC typed and a valid (green) check, Clear selection and Update
//          filter; the popup outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT1IDDX.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT1IDDX'
// Opens the People schema (A_PEOP) at its People object type in the table view, opens Filter > Advanced AQL and types
// an AQL query. Update filter is never clicked and Enter is never pressed.
// Stand-in query: People objects have no Office attribute on the test site, so the query uses Primary location.

import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, openSchema, outline, textOf, treeItem, PEOPLE_SCHEMA } from "../lib/b3-jsm";
import { aqlText, assetsTweaks, filterPopup, PEOPLE_TYPE, typeAql, moreTime } from "../lib/b4-assets";

const QUERY = '"Primary location" != "Amsterdam office" ORDER BY Name ASC';

runRecipe({
  file: "AUC-994-1",
  assetId: "AT1IDDX",
  title: "AUC-994 #1 - Advanced AQL in the object list filter",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openSchema(page, s, PEOPLE_SCHEMA, PEOPLE_TYPE, true);
    await typeAql(page, QUERY);
  },

  async tweak(page, s) {
    await assetsTweaks(page, s);
    await outline(page, filterPopup(page));
  },

  mask: (page) => [page.getByText(/\b\d{4}, \d{1,2}:\d{2}/)],

  async checks(page, c) {
    await checkTexts(c, "Breadcrumbs Assets / Schemas, schema People", page, ["Assets", "Schemas", "People"], mainArea(page));
    await c.check("Schema tree lists People, Department, Cost center", async () => {
      const missing: string[] = [];
      for (const t of ["People", "Department", "Cost center"]) if (!(await treeItem(page, t).isVisible().catch(() => false))) missing.push(t);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await checkTexts(c, "Filter popup: Basic and Advanced AQL tabs", page, ["Basic", "Advanced AQL"], filterPopup(page));
    await c.check("AQL typed in the Advanced AQL box", async () => {
      const t = await aqlText(page);
      return { pass: t.includes("ORDER BY Name ASC"), detail: `"${t.slice(0, 120)}"` };
    });
    await c.check("Hint 'Query pre-filtered by current selected object type ID'", async () => {
      const t = await textOf(filterPopup(page));
      const ok = /pre-filtered/i.test(t);
      return { pass: ok, detail: ok ? "Present" : `Popup text: ${t.replace(/\s+/g, " ").slice(0, 160)}` };
    });
    await c.check("Buttons Clear selection and Update filter", async () => {
      const t = await textOf(filterPopup(page));
      const clear = t.includes("Clear selection") ? "Clear selection" : t.includes("Clear filter") ? "Clear filter" : "";
      const update = t.includes("Update filter");
      return { pass: clear === "Clear selection" && update, detail: `Clear button: "${clear || "missing"}"${clear === "Clear filter" ? " (UI change: was Clear selection)" : ""}; Update filter: ${update}` };
    });
  },
});
