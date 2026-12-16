// Lesson:  AUC-380 - What is Jira?
//          https://community.atlassian.com/t5/custom/page/page-id/what-is-jira
// Image:   #1, section "How does your team use Jira?" (Employee Onboarding board: tabs, search, Filter,
//          Group: Status, columns To Do / In progress / Done / In review; nothing outlined)
//          https://dam-cdn.atl.orangelogic.com/AssetLink/0144k181gs2qvhrt280hdu0u1wrn2q8t.png
// Recipe:  public.screenshot_recipes where asset_id = '0144k181gs2qvhrt280hdu0u1wrn2q8t'
// Opens the Employee Onboarding (EO) board, the lesson's own team-managed business space. Nothing is changed.
// People become fake names. Cards are masked (their dates and order can change).

import { Page } from "@playwright/test";
import { runRecipe } from "../lib/recipe";
import { basicTweaks } from "../lib/b3-jreports";
import { fakeBoardAvatars } from "../lib/b3-jboards";
import { EO_BOARD, lines, main, openAndWait } from "../lib/b4-jspaces";

const cards = (page: Page) => page.locator('[data-testid="board.content.cell.card"]');

runRecipe({
  file: "AUC-380-1",
  assetId: "0144k181gs2qvhrt280hdu0u1wrn2q8t",
  title: "AUC-380 #1 - Employee Onboarding board",
  product: "jira",

  async navigate(page, s) {
    await openAndWait(page, s, EO_BOARD, (p) => cards(p), "Employee Onboarding board");
    await page.mouse.move(1279, 799);
  },

  async tweak(page, s) {
    await fakeBoardAvatars(page);
    await basicTweaks(page, s);
  },

  mask: (page) => [cards(page)],

  async checks(page, c) {
    await c.check("Heading 'Employee Onboarding'", async () => {
      const v = await page.getByRole("heading", { name: "Employee Onboarding" }).first().isVisible().catch(() => false);
      return { pass: v, detail: v ? "Present" : "Missing" };
    });
    await c.check("Tabs: Summary, Board, List, Calendar, Timeline, Approvals, Forms, Pages, Attachments", async () => {
      const t = (await lines(main(page))).join("\n");
      const missing = ["Summary", "Board", "List", "Calendar", "Timeline", "Approvals", "Forms", "Pages", "Attachments"].filter((w) => !new RegExp(`^${w}$`, "m").test(t));
      const extra = ["Capacity"].filter((w) => new RegExp(`^${w}$`, "m").test(t));
      const more = /^More$/m.test(t) ? " (some may be under More)" : "";
      return { pass: !missing.length, detail: `${missing.length ? `Missing: ${missing.join(", ")}${more}` : "All present"}${extra.length ? `; UI change: new tab ${extra.join(", ")}` : ""}` };
    });
    await c.check("Board controls: Search board, Filter, Group: Status", async () => {
      const t = (await lines(main(page))).join("\n");
      const search = await main(page).getByPlaceholder(/Search board/i).first().isVisible().catch(() => false);
      const missing = [search ? "" : "Search board", /^Filter$/m.test(t) ? "" : "Filter", /Group: Status/.test(t) ? "" : "Group: Status"].filter(Boolean);
      const why = missing.includes("Group: Status") && /^Group$/m.test(t) ? " (site settings: the board is not grouped by status)" : "";
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}${why}` : "All present" };
    });
    await c.check("Columns: To Do, In Progress, Done, In Review", async () => {
      const t = (await lines(main(page))).join("\n").toUpperCase();
      const missing = ["TO DO", "IN PROGRESS", "DONE", "IN REVIEW"].filter((w) => !t.includes(w));
      return { pass: !missing.length, detail: missing.length ? `Missing: ${missing.join(", ")}` : "All present" };
    });
    await c.check("Cards on the board", async () => {
      const n = await cards(page).count();
      return { pass: n > 0, detail: `${n} cards (lesson: 11)` };
    });
  },
});
