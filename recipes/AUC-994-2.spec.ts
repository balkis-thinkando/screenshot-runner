// Lesson:  AUC-994 - Find your assets with AQL
//          https://community.atlassian.com/learning/lesson/find-jira-service-management-assets-aql
// Image:   #2 (Hardware assets schema, root Hardware object type; the Filter popup on the Advanced AQL tab with the dot
//          notation query objectType = Laptops AND Model.Ram = "8GB" typed; the popup outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT1IDDY.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT1IDDY'
// Opens the Hardware assets schema (A_HA) at its root Hardware object type in the table view, opens Filter > Advanced
// AQL and types a dot notation query. Update filter is never clicked and Enter is never pressed.
// Stand-in query: the site's laptops have no Model with a RAM attribute, so the dot notation uses Manufacturer.Name.

import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, openSchema, outline, textOf, treeItem, HARDWARE_SCHEMA } from "../lib/b3-jsm";
import { aqlText, assetsTweaks, filterPopup, typeAql, moreTime } from "../lib/b4-assets";

const HARDWARE_TYPE = 20;
const QUERY = 'objectType = Laptop AND Manufacturer.Name = "Apple"';

runRecipe({
  file: "AUC-994-2",
  assetId: "AT1IDDY",
  title: "AUC-994 #2 - AQL with dot notation in the object list filter",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openSchema(page, s, HARDWARE_SCHEMA, HARDWARE_TYPE, true);
    await typeAql(page, QUERY);
  },

  async tweak(page, s) {
    await assetsTweaks(page, s);
    await outline(page, filterPopup(page));
  },

  mask: (page) => [page.getByText(/\b\d{4}, \d{1,2}:\d{2}/)],

  async checks(page, c) {
    await checkTexts(c, "Breadcrumbs Assets / Schemas, schema Hardware assets", page, ["Assets", "Schemas", "Hardware assets"], mainArea(page));
    await c.check("Schema tree: Hardware with End user compute > Laptop, Infrastructure, Network gear", async () => {
      const missing: string[] = [];
      for (const t of ["Hardware", "Laptop"]) if (!(await treeItem(page, t).isVisible().catch(() => false))) missing.push(t);
      const text = await textOf(mainArea(page));
      for (const t of ["End user co", "Infrastructure", "Network gear"]) if (!text.includes(t)) missing.push(t);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await checkTexts(c, "Filter popup: Basic and Advanced AQL tabs", page, ["Basic", "Advanced AQL"], filterPopup(page));
    await c.check("Dot notation AQL typed (attribute.attribute)", async () => {
      const t = await aqlText(page);
      return { pass: t.includes("Manufacturer.Name"), detail: `"${t.slice(0, 120)}"` };
    });
    await c.check("Buttons Clear selection and Update filter", async () => {
      const t = await textOf(filterPopup(page));
      const clear = t.includes("Clear selection") ? "Clear selection" : t.includes("Clear filter") ? "Clear filter" : "";
      const update = t.includes("Update filter");
      return { pass: clear === "Clear selection" && update, detail: `Clear button: "${clear || "missing"}"${clear === "Clear filter" ? " (UI change: was Clear selection)" : ""}; Update filter: ${update}` };
    });
  },
});
