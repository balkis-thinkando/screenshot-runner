// Lesson:  AUC-939 - Configure knowledge base access and permissions
//          https://community.atlassian.com/learning/lesson/configure-knowledge-base-access-and-permissions
// Image:   #2 (Jira admin settings > Jira apps > Jira Service Management > Knowledge base permissions: intro, "All
//          logged-in users" switch (on) with its description (outlined), "Anyone" switch (off) with its description)
//          https://dam-cdn.atl.orangelogic.com/CDNLink/AT14QDS.png
// Recipe:  public.screenshot_recipes where asset_id = 'AT14QDS'
// Opens Jira admin settings > Jira apps > Jira Service Management > Knowledge base permissions. No switch is touched.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { checkHeading, checkTexts, openAndWait, settle } from "../lib/b3-jsm";
import { areaRect, checkSwitch, hideTour, outlineRects, settingsTweaks } from "../lib/b4-jsm";

const navLink = (page: Page) => page.getByRole("link", { name: /^Knowledge base perm/ }).first();
const allUsers = (page: Page) => page.getByText("All logged-in users", { exact: true }).first();

runRecipe({
  file: "AUC-939-2",
  assetId: "AT14QDS",
  title: "AUC-939 #2 - Knowledge base permissions in Jira admin",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/jira/settings/products/jira-service-management-knowledge-base-permissions", (p) => p.getByRole("heading", { name: "Knowledge base permissions" }));
    // The lesson's sidebar shows the Knowledge base permissions item (lower in the list)
    await navLink(page).scrollIntoViewIfNeeded({ timeout: 5_000 }).catch(() => {});
    await settle(page);
  },

  async tweak(page, s) {
    await settingsTweaks(page, s);
    await hideTour(page, "Save time during incidents with templates");
    await outlineRects(page, [await areaRect([allUsers(page), page.getByText(/Allow admins to make their Confluence spaces accessible/).first(), page.locator("[role=switch], input[type=checkbox]").first()])], { pad: 12 });
  },

  async checks(page, c) {
    await checkHeading(c, "Heading 'Knowledge base permissions'", page, "Knowledge base permissions");
    await checkTexts(c, "Intro 'Configure how space admins can manage who can view and edit articles...'", page, ["Configure how space admins can manage who can view and edit articles"]);
    await c.check("Link 'Learn more about who can access your knowledge base.'", async () => {
      const learn = await page.getByText(/Learn more about who can access your knowledge base/).first().isVisible().catch(() => false);
      const read = await page.getByText(/Read more about who can access your knowledge/).first().isVisible().catch(() => false);
      return { pass: learn, detail: learn ? "Present" : read ? "UI change: the link now reads 'Read more about who can access your knowledge base.'" : "Missing" };
    });
    await checkSwitch(c, "'All logged-in users' switch, on", page, /All logged-in users/, true);
    await checkTexts(c, "'All logged-in users' description", page, ["Allow admins to make their Confluence spaces accessible to the logged-in users of their service space."]);
    await checkSwitch(c, "'Anyone' switch, off", page, /^Anyone/, false);
    await checkTexts(c, "'Anyone' description", page, ["Allow space admins to make their knowledge base spaces public"]);
    await checkTexts(c, "Sidebar: Jira Service Management > Configuration, Email requests, Customer access, Knowledge base permissions", page, ["Jira Service Management", "Configuration", "Email requests", "Customer access"]);
  },
});
