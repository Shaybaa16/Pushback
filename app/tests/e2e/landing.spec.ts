import { expect, test, type Page } from "@playwright/test";
import { pickExample } from "./helpers";

// Runs against AI_PROVIDER=mock (playwright.config.ts): no AI quota. Uses the real Supabase
// project: each submitting test makes one anonymous user (test data, cleared in plan step 15).

const OFFER = "What are you selling, and to whom?";
const CHANNEL = "How will you get your first 10 customers?";

// Next 16 keeps the previous page mounted but hidden after a navigation, so match visible fields only.
const field = (page: Page, label: string) => page.getByLabel(label).filter({ visible: true });

test("landing page shows the headline and the form", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your go-to-market plan, pressure-tested." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pressure-test my plan" })).toBeDisabled();
});

test("a short field shows an inline message and keeps the button disabled", async ({ page }) => {
  await page.goto("/");
  const offer = field(page, OFFER);
  await offer.fill("An app");
  await offer.blur();
  await expect(page.getByText("A bit more, please: at least 20 characters.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pressure-test my plan" })).toBeDisabled();
});

test("example → submit → plan page shows all 5 parts, and a refresh keeps them", async ({ page }) => {
  await page.goto("/");
  await pickExample(page, "An AI meal planner");

  // Picking an example fills the form but never submits it (spec 3.1).
  await expect(field(page, OFFER)).toHaveValue(/meal-planning app/);
  await expect(page.getByTestId("verdict")).toHaveCount(0);

  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await page.waitForURL(/\/p\/[0-9a-f-]{36}$/);

  await expect(page.getByTestId("verdict")).toBeVisible();
  for (const id of ["riskiest-assumption", "scores", "questions", "test-this-week"]) {
    await expect(page.getByTestId(id)).toBeVisible();
  }
  await expect(page.getByTestId("score-card")).toHaveCount(3);
  await expect(page.getByTestId("questions").getByRole("listitem")).toHaveCount(3);

  // Unchanged example: re-score stays disabled and the hint says to edit it.
  await expect(page.getByRole("button", { name: "Revise and re-score" })).toBeDisabled();
  await expect(page.getByText("Edit it to make it yours, then re-score.")).toBeVisible();

  // Saved in Supabase: a refresh keeps the critique (plan step 5 proof).
  await page.reload();
  await expect(page.getByTestId("test-this-week")).toBeVisible();
  await expect(field(page, OFFER)).toHaveValue(/meal-planning app/);
});

test("a typed plan → critique → edit → re-score saves a new version", async ({ page }) => {
  await page.goto("/");
  await field(page, OFFER).fill("A booking tool for independent dog groomers in Manchester, $20 a month.");
  await field(page, CHANNEL).fill("Walk into the 30 grooming salons nearest me and offer a free month.");
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await page.waitForURL(/\/p\//);
  await expect(page.getByTestId("test-this-week")).toBeVisible();
  await expect(page.getByText("1 free re-score left.")).toBeVisible();

  const rescore = page.getByRole("button", { name: "Revise and re-score" });
  await expect(rescore).toBeDisabled();
  const revised = "Walk into the 30 grooming salons nearest me, offer a free month, then ask each for two referrals.";
  await field(page, CHANNEL).fill(revised);
  await expect(rescore).toBeEnabled();
  await rescore.click();

  await expect(page.getByText("Next re-score is Pro.")).toBeVisible();
  await expect(page.getByTestId("test-this-week")).toBeVisible();

  // Step 6: the strip compares v2 with v1. The mock gives the same scores each time: 2 → 2, 3 → 3, 5 → 5.
  const strip = page.getByTestId("score-delta-strip");
  await expect(strip).toBeVisible();
  await expect(strip.getByRole("heading")).toHaveText("Change since v1");
  await expect(page.getByTestId("delta-icp")).toContainText("2 → 2");
  await expect(page.getByTestId("delta-offer")).toContainText("5 → 5");
  for (const k of ["icp", "channel", "offer"]) {
    await expect(page.getByTestId(`delta-${k}`)).toHaveAttribute("data-direction", "same");
  }

  // The version switcher opens v1, which has nothing before it, so no strip.
  const versions = page.getByRole("navigation", { name: "Versions of this plan" });
  await expect(versions.getByRole("button", { name: "v2" })).toHaveAttribute("aria-current", "true");
  await versions.getByRole("button", { name: "v1" }).click();
  await expect(versions.getByRole("button", { name: "v1" })).toHaveAttribute("aria-current", "true");
  await expect(strip).toHaveCount(0);
  await expect(page.getByTestId("verdict")).toBeVisible();

  await page.reload();
  await expect(field(page, CHANNEL)).toHaveValue(revised);
  await expect(page.getByTestId("score-delta-strip")).toBeVisible();
});

test("someone else's or a made-up plan link shows the 404 page", async ({ page }) => {
  await page.goto("/p/00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("heading", { name: "This page doesn't exist." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Pressure-test a plan" })).toBeVisible();
});
