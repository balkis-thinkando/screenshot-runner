// Lesson:  AUC-3530 - Create a Jira Service Management Assets field
//          https://community.atlassian.com/learning/lesson/create-a-jira-service-management-assets-field
// Image:   #5 (Jira admin settings > Screens, Configure Screen for "CS: Jira Service Management: Incident View/Edit
//          Screen": field list, and the Select Field picker at the bottom with "Affected" typed and the option
//          "Affected hardware" shown; the Screens sidebar item and the picker outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/6hc0081t8l3027kgjc2u284udggda050.png
// Recipe:  public.screenshot_recipes where asset_id = '6hc0081t8l3027kgjc2u284udggda050'
// Opens Configure Screen for the same screen on the test site (CS: Jira Service Management: Incident View/Edit Screen,
// id 10182) and types "Affected" into the Select Field picker. The option is never clicked and Enter is never
// pressed, so no field is added to the screen.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { moreTime } from "../lib/b4-assets";
import { openSettingsPage, jadminTweaks, sidebarLink } from "../lib/b3-jadmin";
import { spotlightAreas } from "../lib/tweaks";
import { textOf } from "../lib/b3-jsm";

const SCREEN = { id: 10182, name: "CS: Jira Service Management: Incident View/Edit Screen" };
const picker = (page: Page) => page.getByPlaceholder("Select Field ...").first();
/** The picker's suggestions (an AUI dropdown list). */
const options = (page: Page) => page.locator(".aui-list-item:visible, [role=option]:visible");
const option = (page: Page) => options(page).filter({ hasText: "Affected hardware" }).first();

runRecipe({
  file: "AUC-3530-5",
  assetId: "6hc0081t8l3027kgjc2u284udggda050",
  title: "AUC-3530 #5 - Add an Assets field to a screen",
  product: "jira",

  async navigate(page, s) {
    moreTime();
    await openSettingsPage(page, s, `/secure/admin/ConfigureFieldScreen.jspa?id=${SCREEN.id}`, page.getByText("Configure Screen").first(), "Configure Screen");
    await picker(page).waitFor({ timeout: 60_000 });
    // Put the picker in the lower half of the window so its suggestions fit, as in the lesson
    // The picker is the last thing on the page: add room under it (display only) so its suggestions fit in the window
    await picker(page).evaluate((el) => {
      const pad = document.createElement("div");
      pad.setAttribute("data-screenshot-tweak", "room");
      pad.style.height = "260px";
      (el.closest("form") ?? el.parentElement!).after(pad);
      el.scrollIntoView({ block: "center" });
    });
    await page.waitForTimeout(800);
    await picker(page).click();
    await page.keyboard.type("Affected", { delay: 80 });
    await option(page).waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1_000);
  },

  async tweak(page, s) {
    await jadminTweaks(page, s);
    const areas = [];
    const screens = sidebarLink(page, "Screens");
    if (await screens.isVisible().catch(() => false)) areas.push(screens);
    areas.push(await option(page).isVisible().catch(() => false) ? [picker(page), option(page)] : picker(page));
    await spotlightAreas(page, areas);
  },

  async checks(page, c) {
    await c.check("Heading Configure Screen with the screen name", async () => {
      const text = await textOf(page.locator("main, [role=main], body").first());
      const ok = text.includes("Configure Screen") && text.includes(SCREEN.name);
      return { pass: ok, detail: ok ? "Present" : `Configure Screen: ${text.includes("Configure Screen")}; screen name: ${text.includes(SCREEN.name)}` };
    });
    await c.check("Tabs: Default and Add Tab", async () => {
      const text = await textOf(page.locator("main, [role=main], body").first());
      const ok = text.includes("Default") && text.includes("Add Tab");
      return { pass: ok, detail: ok ? "Present" : "Missing" };
    });
    await c.check("Field list includes Summary, Priority, Urgency, Impact, Severity", async () => {
      const text = await textOf(page.locator("main, [role=main], body").first());
      const missing = ["Summary", "Priority", "Urgency", "Impact", "Severity"].filter((t) => !text.includes(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Select Field picker shows 'Affected hardware' for 'Affected'", async () => {
      const v = await option(page).isVisible().catch(() => false);
      const all = (await options(page).allInnerTexts().catch(() => [])).map((t) => t.trim()).filter(Boolean).slice(0, 5);
      return { pass: v, detail: v ? `Options: ${all.join(", ")}` : `Not shown; options: ${all.join(", ") || "none"}` };
    });
    await c.check("Sidebar: Screens selected under Screens", async () => {
      const v = await sidebarLink(page, "Screens").isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
  },
});
