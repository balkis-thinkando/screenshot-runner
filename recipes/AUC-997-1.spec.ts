// Lesson:  AUC-997 - Assets automation in Jira Service Management
//          https://community.atlassian.com/learning/lesson/assets-automation-in-jira-service-management
// Image:   #1 (Use Jira Automation with Assets: Jira admin settings > Global automation, flow "Create Onboarding work
//          item on new Employee" in the flow builder: trigger Object created (from People), condition Object matches
//          AQL (objectType = People), action Create a new Employee onboarding in Human Resources; Enabled toggle,
//          Save; Flow details: Name, Description, Scope Global, Owner, Actor, Notify on error; no outline)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/7e1nhbl5yd6spt5hvi3a7264i0sru56k.png
// Recipe:  public.screenshot_recipes where asset_id = '7e1nhbl5yd6spt5hvi3a7264i0sru56k'
// Opens the global flow "Create Onboarding work item on new Employee (test)" (test data 8 Dec 2026: trigger on new
// objects in Test imports (test), action creates a Service request in Facilities). Read only: the toggle, Save and the
// steps are never clicked. Display only: " (test)" removed, the test description emptied, fake owner name.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, jsmTweaks, setTexts } from "../lib/b3-jsm";
import { openSignedIn } from "../lib/jira";
import { moreTime } from "../lib/b4-assets";
import { checkVisible, TIMP } from "../lib/b5-jpdassets";

const nameInput = (page: Page) => page.locator('input[name="name"]').first();

runRecipe({
  file: "AUC-997-1",
  assetId: "7e1nhbl5yd6spt5hvi3a7264i0sru56k",
  title: "AUC-997 #1 - Global automation flow on new Assets object",
  product: "jira",

  async navigate(page, s) {
    moreTime(300_000);
    await openSignedIn(page, s, `/jira/settings/automation#/rule/${TIMP.rule.id}`);
    // The automation app sometimes stays blank on first load: reload once
    const loaded = () => page.waitForFunction((name) => (document.querySelector('input[name="name"]') as HTMLInputElement | null)?.value === name, TIMP.rule.name, { timeout: 60_000 });
    if (!(await loaded().then(() => true, () => false))) {
      await page.reload({ waitUntil: "commit" });
      await loaded();
    }
    await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
    await page.waitForTimeout(3_000);
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await jsmTweaks(page, s);
    await setTexts(page.locator("body"), " (test)", "");
    // The test flow's description (the lesson's is empty); display only, never saved
    await page.evaluate(() => document.querySelectorAll("textarea").forEach((t) => { (t as HTMLTextAreaElement).value = ""; }));
    await nameInput(page).evaluate((el) => { (el as HTMLInputElement).scrollLeft = 0; });
  },

  async checks(page, c) {
    await checkTexts(c, "Flow name in the header", page, ["Create Onboarding work item on new Employee"]);
    await checkTexts(c, "Sidebar Jira admin settings > Global automation", page, ["Jira admin settings", "Global automation"]);
    await checkTexts(c, "Trigger Object created", page, ["Object created"]);
    await checkTexts(c, "Condition Object matches AQL (objectType = People)", page, ["Object matches AQL", "objectType = People"]);
    await checkTexts(c, "Action Create a new work item", page, ["Create a new"]);
    await c.check("Flow is Enabled", async () => {
      const t = await page.locator("body").innerText();
      const ok = /Enabled/.test(t);
      return { pass: ok, detail: ok ? "Enabled" : "Toggle does not show Enabled" };
    });
    await checkVisible(c, "Save button", page.getByRole("button", { name: "Save", exact: true }));
    await checkTexts(c, "Flow details: Name, Description, Owner, Notify on error", page, ["Flow details", "Name", "Description", "Owner", "Notify on error"]);
    await c.check("Flow details: Scope Global and Actor", async () => {
      const t = await page.locator("body").innerText();
      const missing = ["Scope", "Actor"].filter((x) => !new RegExp(`(^|\\n)\\s*${x}\\b`).test(t));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")} (Dec 2026: "Flow settings have moved" to the Settings panel)` : "Present" };
    });
  },
});
