// Lesson:  AUC-3530 - Create a Jira Service Management Assets field
//          https://community.atlassian.com/learning/lesson/create-a-jira-service-management-assets-field
// Image:   #4 (Jira admin settings, Assets objects field configuration - Application Impacted (customfield_10098):
//          Field scope (Object schema, Filter scope (AQL), Filter issue scope (AQL)) and User interaction (three
//          attribute pickers, two toggles) outlined with markers)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/gk54s0abw5cj88g0q5r31ikg2u48kjrv.png
// Recipe:  public.screenshot_recipes where asset_id = 'gk54s0abw5cj88g0q5r31ikg2u48kjrv'
// Opens the configuration page of the same field on the test site (Application Impacted, customfield_10098, context
// 10209). Nothing is changed: no field is touched and Save is never clicked.
// Test data: the field's Object schema is empty (the site has no Application Portfolio schema) and its Filter issue
// scope is empty (the lesson's is Owner = ${assignee.label}).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { moreTime } from "../lib/b4-assets";
import { openSettingsPage, heading, jadminTweaks } from "../lib/b3-jadmin";
import { spotlightAreas } from "../lib/tweaks";
import { mainArea, textOf } from "../lib/b3-jsm";

const PATH = "/secure/admin/CmdbObjectFieldConfiguration?fieldConfigSchemeId=10209&fieldConfigId=10209&customFieldId=10098";
const TITLE = "Assets objects field configuration - Application Impacted (customfield_10098)";

const label = (page: Page, text: string) => page.locator("label:visible, [id$=-label]:visible").filter({ hasText: text }).first();
/** The block of a form field: its label's parent holding the input. */
const block = (page: Page, text: string) => label(page, text).locator("xpath=ancestor::*[.//input or .//*[@role='combobox'] or .//*[@role='switch']][1]");

runRecipe({
  file: "AUC-3530-4",
  assetId: "gk54s0abw5cj88g0q5r31ikg2u48kjrv",
  title: "AUC-3530 #4 - Assets objects field configuration",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openSettingsPage(page, s, PATH, page.getByText(/Assets objects field configuration/).first(), "the Assets field configuration");
    await page.getByText("User interaction").first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2_000);
    // Lesson view: the title at the top, then Field scope and User interaction
    await page.getByText(/Assets objects field configuration/).first().evaluate((h) => {
      h.scrollIntoView({ block: "start" });
      // Leave a little space above the title, as in the lesson
      for (let a = h.parentElement; a; a = a.parentElement) if (a.scrollHeight > a.clientHeight && a.scrollTop > 0) { a.scrollTop -= 24; break; }
      if (document.scrollingElement && document.scrollingElement.scrollTop > 0) document.scrollingElement.scrollTop -= 24;
    });
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jadminTweaks(page, s);
    const areas = [];
    const scope = [block(page, "Object schema"), block(page, "Filter issue scope")];
    const ui = [block(page, "Display and search across"), block(page, "Display a default object")];
    for (const a of [scope, ui]) if (await a[0].isVisible().catch(() => false)) areas.push(a.filter((l) => l));
    // spotlightAreas needs every part visible: keep the visible parts of each area
    const shown = [];
    for (const a of areas) {
      const parts = [];
      for (const l of a) if (await l.isVisible().catch(() => false) && (await l.boundingBox())?.height) parts.push(l);
      if (parts.length) shown.push(parts);
    }
    if (shown.length) await spotlightAreas(page, shown);
  },

  async checks(page, c) {
    await c.check(`Title "${TITLE}"`, async () => {
      const t = (await textOf(page.getByText(/Assets objects field configuration/).first())).replace(/\s+/g, " ");
      return { pass: t === TITLE, detail: `"${t}"` };
    });
    await c.check("Sections Field scope and User interaction", async () => {
      const text = await textOf(mainArea(page));
      const missing = ["Field scope", "User interaction"].filter((t) => !text.includes(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "Present" };
    });
    await c.check("Field scope: Object schema, Filter scope (AQL), Filter issue scope (AQL)", async () => {
      const text = await textOf(mainArea(page));
      const missing = ["Object schema", "Filter scope (AQL)", "Filter issue scope (AQL)"].filter((t) => !text.includes(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Object schema selected (Application Portfolio)", async () => {
      const t = await textOf(block(page, "Object schema"));
      const ok = t.includes("Application Portfolio");
      return { pass: ok, detail: ok ? "Present" : "Test data: no object schema selected (the site has no Application Portfolio schema)" };
    });
    await c.check("Filter scope AQL: objectType = \"Application\" AND \"Status\" != \"Retired\"", async () => {
      const v = await page.locator("input:visible, textarea:visible").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
      const ok = v.some((x) => x.includes('objectType = "Application"'));
      return { pass: ok, detail: ok ? "Present" : `Values: ${v.filter(Boolean).join(" / ").slice(0, 120)}` };
    });
    await c.check("User interaction: three attribute pickers and two toggles", async () => {
      const text = await textOf(mainArea(page));
      const want = ["Display and search across these attributes in the custom field", "Display these attributes in the issue view", "Display these attributes in the portal request details view", "Field can store multiple objects", "Display a default object when this field appears in a customer portal"];
      const missing = want.filter((t) => !text.includes(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join("; ")}` : "All present" };
    });
    await c.check("Issue view attributes: Name, Deployment Method, Status", async () => {
      const t = await textOf(block(page, "Display these attributes in the issue view"));
      const missing = ["Name", "Deployment Method", "Status"].filter((x) => !t.includes(x));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
  },
});
