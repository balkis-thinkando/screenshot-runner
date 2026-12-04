// Lesson:  AUC-421 - What is Jira Service Management?
//          https://community.atlassian.com/learning/lesson/what-is-jira-service-management
// Image:   #1 (Help center home: a grid of portal tiles with icon, name and description, e.g. IT Support, Facilities,
//          Legal, Human resources, Marketing, Security; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/emt0t2o6a4242t0845b41ykk8h63wv4u.png
// Recipe:  public.screenshot_recipes where asset_id = 'emt0t2o6a4242t0845b41ykk8h63wv4u'
// Opens the help center, clicks "Show more portals" (display only) and scrolls to the portal tiles. Portal names
// are site data (Service Desk, Facilities Services, Human Resources...). Nothing is requested.

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { jsmTweaks, openAndWait } from "../lib/b3-jsm";

const featured = (page: Page) => page.getByRole("heading", { name: /portals/i }).first();
const showMore = (page: Page) => page.getByRole("button", { name: /Show more portals/ }).or(page.getByRole("link", { name: /Show more portals/ })).first();
/** Portal tiles: card-sized links (anchors or role=link) on the help center. */
const tiles = (page: Page) => page.locator("a:visible, [role=link]:visible").filter({ hasText: /\S/ });
/** Boxes of the card-sized tiles. */
const tileBoxes = (page: Page) =>
  tiles(page).evaluateAll((els) =>
    els.map((e) => ({ r: e.getBoundingClientRect(), t: (e as HTMLElement).innerText }))
      .filter(({ r }) => r.width > 250 && r.height > 90 && r.bottom > 0 && r.top < innerHeight)
      .map(({ r, t }) => ({ x: Math.round(r.x), y: Math.round(r.y), t })),
  );

runRecipe({
  file: "AUC-421-1",
  assetId: "emt0t2o6a4242t0845b41ykk8h63wv4u",
  title: "AUC-421 #1 - Help center portal tiles",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, "/servicedesk/customer/portals", (p) => featured(p));
    if (await showMore(page).isVisible().catch(() => false)) {
      await showMore(page).click();
      await page.waitForTimeout(2_000);
    }
    // The tiles fill the window, as in the lesson
    await featured(page).evaluate((el) => el.scrollIntoView({ block: "start" }));
    // Clicking "Show more" leaves keyboard focus on the first new tile: drop it
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.waitForTimeout(1_000);
    await page.mouse.move(1279, 799);
  },

  tweak: (page, s) => jsmTweaks(page, s),

  async checks(page, c) {
    await c.check("Portal tiles in a grid (at least 6 in view, three per row)", async () => {
      const boxes = await tileBoxes(page);
      const cols = new Set(boxes.map((b) => b.x)).size;
      return { pass: boxes.length >= 6 && cols >= 3, detail: `${boxes.length} tiles in ${cols} columns` };
    });
    await c.check("Each tile has a name and a description", async () => {
      const texts = (await tileBoxes(page)).map((b) => b.t);
      const bad = texts.filter((t) => t.trim() && t.trim().split("\n").filter((l) => l.trim()).length < 2).length;
      return { pass: texts.length > 0 && !bad, detail: `${texts.length} tiles, ${bad} without a description` };
    });
    await c.check("Lesson portals (IT Support, Facilities, Human resources, Marketing)", async () => {
      const t = (await tileBoxes(page)).map((b) => b.t).join("\n");
      const found = ["IT Support|Service Desk", "Facilities", "Human Resources", "Marketing"].filter((n) => new RegExp(n, "i").test(t));
      return { pass: found.length === 4, detail: `Found ${found.length} of 4 (portal names are site data; Service Desk stands in for IT Support)` };
    });
  },
});
