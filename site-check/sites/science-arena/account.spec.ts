/**
 * sites/science-arena/account.spec.ts
 *
 * SCIENCE ARENA-ONLY CHECKS that need an account. Tagged @account so they can be left out
 * with `npm run test:public`. They are skipped (not failed) when the SITECHECK_EMAIL and
 * SITECHECK_PASSWORD secrets are not set yet.
 *
 * The steps run in order, in one browser window, like a real person would:
 *   1. Sign in with the test account.
 *   2. Check the hidden test event is NOT on the public events list.
 *   3. Open the test event's page and press "Register now".
 *   4. Fill in and submit the registration form (a real registration).
 *   5. Open "My events" and check the registration shows as Confirmed.
 *   6. Remove the registration again (through the database clean-up function), and check it's
 *      gone from "My events".
 *   7. Open the event and registration pages at phone size.
 *
 * If a step fails, the later steps are skipped, but the clean-up in afterAll still runs, so a
 * failed day never leaves a registration behind. The next run also clears leftovers first.
 *
 * On every step the browser console and network are watched too (generic/page-watch.ts).
 */
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { site } from "../index";
import { watchPage, openAndSettle, formatProblems } from "../../generic/page-watch";
import { accountLogin } from "../../support/env";
import { signInToDatabase, findTestEvent, clearMyTestRegistrations, type TestEvent } from "../../support/supabase";

const login = accountLogin();

test.describe("Science Arena account checks @account", () => {
  // Steps depend on each other (you must be signed in to register), so run them in order.
  test.describe.configure({ mode: "serial" });
  test.skip(!login, "SITECHECK_EMAIL / SITECHECK_PASSWORD are not set. See site-check/README.md.");

  let db: SupabaseClient; //       database client signed in as the test account
  let event: TestEvent; //         the hidden test event
  let context: BrowserContext; //  one browser window shared by all steps (keeps the sign-in)
  let page: Page;
  let watcher: ReturnType<typeof watchPage>;

  /** Fails the current step if the console or network showed problems during it, then resets. */
  const expectNoPageProblems = () => {
    const found = watcher.problems.splice(0); // take and clear
    expect(found, formatProblems(found)).toEqual([]);
  };

  test.beforeAll(async ({ browser }) => {
    db = await signInToDatabase(login!);
    event = await findTestEvent(db);
    // Clear anything an earlier run left behind (for example if GitHub stopped it halfway).
    await clearMyTestRegistrations(db);
    context = await browser.newContext();
    page = await context.newPage();
    watcher = watchPage(page, site);
  });

  test.afterAll(async () => {
    // Always try to clean up, even if a step failed. Errors here are already reported by step 6.
    if (db) await clearMyTestRegistrations(db).catch(() => {});
    await db?.auth.signOut().catch(() => {});
    await context?.close();
  });

  test("1. signs in with the test account", async () => {
    watcher.setCurrent("/auth/login");
    await page.goto("/auth/login?next=/dashboard");
    // The page has two forms (password and email code); use the one with a password box.
    const form = page.locator("form", { has: page.locator('input[name="password"]') });
    await form.locator('input[name="email"]').fill(login!.email);
    await form.locator('input[name="password"]').fill(login!.password);
    await form.getByRole("button", { name: "Sign in", exact: true }).click();

    // Success = sent on to the dashboard. Failure = an error message under the form.
    const error = form.getByRole("alert");
    await expect(page.getByRole("heading", { name: "My events" }).or(error)).toBeVisible({ timeout: 30_000 });
    if (await error.isVisible()) throw new Error(`Sign-in failed: "${await error.innerText()}"`);
    await expect(page).toHaveURL(/\/dashboard/);
    expectNoPageProblems();
  });

  test("2. the hidden test event is not on the public events list", async () => {
    watcher.setCurrent("/events");
    await openAndSettle(page, "/events");
    await expect(page.locator(`a[href*="/events/${event.slug}"]`)).toHaveCount(0);
    expectNoPageProblems();
  });

  test("3. the test event page opens and Register now works", async () => {
    const path = `/events/${event.slug}`;
    watcher.setCurrent(path);
    const status = await openAndSettle(page, path);
    expect(status, `${path} answered ${status}`).toBeLessThan(400);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(event.title);

    await page.getByRole("link", { name: /Register now/ }).click();
    await expect(page).toHaveURL(new RegExp(`/events/${event.slug}/register`));
    // Signed in + members-only event = the form says who you are registering as.
    await expect(page.getByText("Registering as")).toBeVisible();
    expectNoPageProblems();
  });

  test("4. submits a real registration", async () => {
    watcher.setCurrent(`/events/${event.slug}/register`);

    // Answer every required question with harmless dummy values. The test event ideally has no
    // questions, but this keeps the test working if someone adds some.
    const required = page.locator("li.lab-row", { has: page.locator(".lab-req") });
    for (let i = 0; i < (await required.count()); i++) await answerQuestion(required.nth(i), login!.email);

    await page.getByRole("button", { name: "Submit registration" }).click();

    // Success = the "Registration received" receipt. Failure = an error line above the button.
    const done = page.getByText("Registration received");
    const error = page.locator("form [role=alert]");
    await expect(done.or(error)).toBeVisible({ timeout: 30_000 });
    if (await error.isVisible()) throw new Error(`The site refused the registration: "${await error.innerText()}"`);
    expectNoPageProblems();
  });

  test("5. the registration shows in My events as Confirmed", async () => {
    watcher.setCurrent("/dashboard");
    await openAndSettle(page, "/dashboard");
    const row = page.locator("li", { has: page.getByRole("link", { name: event.title }) }).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText("Confirmed");
    expectNoPageProblems();
  });

  test("6. removes the test registration again", async () => {
    const removed = await clearMyTestRegistrations(db);
    expect(removed, "the clean-up should have removed today's registration").toBeGreaterThan(0);

    watcher.setCurrent("/dashboard");
    await openAndSettle(page, "/dashboard");
    await expect(page.getByRole("link", { name: event.title })).toHaveCount(0);
    expectNoPageProblems();
  });

  test("7. the test event pages fit a phone screen", async () => {
    await page.setViewportSize({ width: 390, height: 844 }); // about an iPhone 14 / Pixel 7
    for (const path of [`/events/${event.slug}`, `/events/${event.slug}/register`]) {
      watcher.setCurrent(path);
      await openAndSettle(page, path);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(wide, `${path} is ${wide}px wider than the phone screen`).toBeLessThanOrEqual(1);
    }
    expectNoPageProblems();
  });
});

/**
 * Fills one required question on the registration form with a dummy answer that passes the
 * site's checks. `row` is the question's <li>. Handles every field type in src/lib/registration.ts.
 */
async function answerQuestion(row: import("@playwright/test").Locator, email: string) {
  const textarea = row.locator("textarea");
  const input = row.locator("input");
  const select = row.locator("select");
  const radio = row.getByRole("radio").first(); //     "choice" and short "dropdown" (chips)
  const checkbox = row.getByRole("checkbox").first(); // "multi"

  if (await textarea.count()) return textarea.fill("Automated site check");
  if (await select.count()) return select.selectOption({ index: 1 });
  if (await radio.count()) return radio.click();
  if (await checkbox.count()) return checkbox.click();
  if (await input.count()) {
    const type = (await input.getAttribute("type")) ?? "text";
    const value = { email, tel: "01700000000", number: "1", date: "2030-01-01" }[type] ?? "Automated site check";
    return input.fill(value);
  }
}
