// Lesson:  AUC-926 - Configure Jira Service Management notifications
//          https://community.atlassian.com/learning/lesson/configure-jira-service-management-notifications
// Image:   #1 (IT Operations space settings > Notifications > Customer notifications > Templates: intro, Revert subject and
//          styles to default, Subject with Insert variable, Styles with HTML / CSS / Plain text tabs and the HTML code
//          editor, Preview (HTML & CSS) with Send me a test email, Cancel / Save; the editor area outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/8517nx5p1l352xns2g6lx28n6fe76ipy.png
// Recipe:  public.screenshot_recipes where asset_id = '8517nx5p1l352xns2g6lx28n6fe76ipy'
// Opens IT Support (ITS) space settings > Customer notifications (stand-in: the test account is not an ITO admin) and
// clicks "Edit templates", which opens the template editor. Nothing is typed; Save, Revert and Send me a test email
// are never clicked.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkTexts, mainArea, openAndWait } from "../lib/b3-jsm";
import { areaRect, expandSidebar, outlineRects, settingsPath, settingsTweaks } from "../lib/b4-jsm";

const editTemplates = (page: Page) => page.getByRole("button", { name: "Edit templates" }).or(page.getByRole("link", { name: "Edit templates" })).first();
const subject = (page: Page) => mainArea(page).getByText("Subject", { exact: true }).first();
const preview = (page: Page) => mainArea(page).getByText(/^Preview/).first();

runRecipe({
  file: "AUC-926-1",
  assetId: "8517nx5p1l352xns2g6lx28n6fe76ipy",
  title: "AUC-926 #1 - Customer notification templates editor",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, settingsPath("ITS", "customer-notifications"), (p) => editTemplates(p));
    await editTemplates(page).click();
    await subject(page).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(2_000);
    await expandSidebar(page, ["Notifications"]);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    const box = await areaRect([subject(page), preview(page), mainArea(page).getByText(/Send me a test email/).first()]);
    const editor = await areaRect([mainArea(page).locator(".cm-editor, .CodeMirror, [role=textbox], textarea").first()]);
    if (box && editor) box.width = Math.max(box.width, editor.x + editor.width - box.x);
    await outlineRects(page, [box], { pad: 10 });
  },

  async checks(page, c) {
    await checkTexts(c, "Heading 'Templates' and intro about request-related and custom notifications", page, ["Templates", "Templates change the look and style of request-related and custom notifications"], mainArea(page));
    await checkTexts(c, "'Revert subject and styles to default'", page, ["Revert subject and styles to default"], mainArea(page));
    await checkTexts(c, "Subject with Insert variable", page, ["Subject", "Insert variable"], mainArea(page));
    await checkTexts(c, "Styles with tabs HTML, CSS, Plain text", page, ["Styles", "HTML", "CSS", "Plain text"], mainArea(page));
    await c.check("HTML code editor with the default template (jsd-reply-marker-hint)", async () => {
      const t = await mainArea(page).innerText().catch(() => "");
      return { pass: t.includes("jsd-reply-marker-hint"), detail: t.includes("jsd-reply-marker-hint") ? "Present" : "Default HTML not shown (template customised or editor changed)" };
    });
    await checkTexts(c, "Preview (HTML & CSS) with 'Send me a test email'", page, ["Preview", "Send me a test email"], mainArea(page));
    await checkTexts(c, "Sidebar: Notifications > Internal notifications, Customer notifications", page, ["Internal notifications", "Customer notifications"]);
  },
});
