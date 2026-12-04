// Lesson:  AUC-13453 - Support your ITSM team with space configurations
//          https://community.atlassian.com/learning/lesson/support-your-itsm-team-with-space-configurations
// Image:   #1 (IT Operations space settings > Features, Work categories: Service request management, Incident
//          management, Problem management (Premium), Change management (Premium) with their switches on; the Features
//          sidebar item and the cards outlined)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14Q7Z.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14Q7Z'
// Opens IT Operations (ITO) space settings > Features and scrolls to Work categories. No switch is touched.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, openAndWait, sidebarItem } from "../lib/b3-jsm";
import { areaRect, outlineRects, settingsPath, settingsTweaks } from "../lib/b4-jsm";

const CATEGORIES = ["Service request management", "Incident management", "Problem management", "Change management"];
const workCategories = (page: Page) => page.getByRole("heading", { name: "Work categories" }).first();
const card = (page: Page, name: string) => page.getByRole("heading", { name: new RegExp(`^${name}`) }).first();
/** A category's whole card (the box around its heading and switch). */
const cardBox = (page: Page, name: string) => card(page, name).locator("xpath=ancestor::*[.//input[@type='checkbox' or @role='switch']][1]");
/** A category's switch: the first switch after its heading. */
const cardSwitch = (page: Page, name: string) => card(page, name).locator("xpath=following::input[@type='checkbox' or @role='switch'][1]");

runRecipe({
  file: "AUC-13453-1",
  assetId: "AT14Q7Z",
  title: "AUC-13453 #1 - Work categories in space features",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, settingsPath("ITO", "itsm-features"), (p) => p.getByRole("heading", { name: "Work categories" }));
    // Work categories at the top of the page, as in the lesson
    await workCategories(page).evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.mouse.wheel(0, -40);
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    // The cards' boxes have no border of their own: measure the boxes, not their text
    const cards = await Promise.all([cardBox(page, CATEGORIES[0]), cardBox(page, CATEGORIES[3])].map((l) => l.boundingBox().catch(() => null)));
    const shown = cards.filter((b): b is NonNullable<typeof b> => !!b);
    const area = shown.length ? { x: Math.min(...shown.map((b) => b.x)), y: Math.min(...shown.map((b) => b.y)), width: Math.max(...shown.map((b) => b.x + b.width)) - Math.min(...shown.map((b) => b.x)), height: Math.max(...shown.map((b) => b.y + b.height)) - Math.min(...shown.map((b) => b.y)) } : null;
    await outlineRects(page, [await areaRect([sidebarItem(page, "Features")]), area], { pad: 4 });
  },

  async checks(page, c) {
    await checkTexts(c, "Space settings of IT Operations, Features selected", page, ["Space settings", "IT Operations", "Features"]);
    await c.check(`Work categories: ${CATEGORIES.join(", ")}`, async () => {
      const missing: string[] = [];
      for (const n of CATEGORIES) if (!(await card(page, n).isVisible().catch(() => false))) missing.push(n);
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Each work category has a switch, turned on", async () => {
      const states: string[] = [];
      for (const n of CATEGORIES) {
        const on = await cardSwitch(page, n).isChecked().catch(() => null);
        states.push(`${n}: ${on === null ? "no switch" : on ? "on" : "off"}`);
      }
      return { pass: states.every((s) => s.endsWith(": on")), detail: states.join("; ") };
    });
    await checkTexts(c, "Premium badges and 'Learn more' links", page, ["Premium", "Learn more about service requests.", "Learn more about incident management.", "Learn more about problem management.", "Learn more about change management."], mainArea(page));
    await checkTexts(c, "'Service request management features' expander", page, ["Service request management features"], mainArea(page));
  },
});
