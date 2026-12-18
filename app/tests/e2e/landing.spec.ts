import { expect, test } from "@playwright/test";

// Runs against AI_PROVIDER=mock (playwright.config.ts): no network, no quota.

test("landing page shows the headline and the form", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your go-to-market plan, pressure-tested." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pressure-test my plan" })).toBeDisabled();
});

test("example → submit → the verdict shows first → all 5 parts show", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try an example" }).click();
  await page.getByRole("button", { name: "An AI meal planner" }).click();

  // Picking an example fills the form but never submits it (spec 3.1).
  await expect(page.getByLabel("What are you selling, and to whom?")).toHaveValue(/meal-planning app/);
  await expect(page.getByTestId("verdict")).toHaveCount(0);

  await page.getByRole("button", { name: "Pressure-test my plan" }).click();

  await expect(page.getByTestId("verdict")).toBeVisible();
  for (const id of ["riskiest-assumption", "scores", "questions", "test-this-week"]) {
    await expect(page.getByTestId(id)).toBeVisible();
  }
  await expect(page.getByTestId("score-card")).toHaveCount(3);
  await expect(page.getByTestId("questions").getByRole("listitem")).toHaveCount(3);

  // Unchanged example: re-score stays disabled and the hint says to edit it.
  await expect(page.getByRole("button", { name: "Revise and re-score" })).toBeDisabled();
  await expect(page.getByText("Edit it to make it yours, then re-score.")).toBeVisible();
});

test("a short field shows an inline message and keeps the button disabled", async ({ page }) => {
  await page.goto("/");
  const offer = page.getByLabel("What are you selling, and to whom?");
  await offer.fill("An app");
  await offer.blur();
  await expect(page.getByText("A bit more, please: at least 20 characters.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pressure-test my plan" })).toBeDisabled();
});

test("a typed plan gets a critique, and editing it enables re-score", async ({ page }) => {
  await page.goto("/");
  await page
    .getByLabel("What are you selling, and to whom?")
    .fill("A booking tool for independent dog groomers in Manchester, $20 a month.");
  await page
    .getByLabel("How will you get your first 10 customers?")
    .fill("Walk into the 30 grooming salons nearest me and offer a free month.");
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await expect(page.getByTestId("test-this-week")).toBeVisible();

  const rescore = page.getByRole("button", { name: "Revise and re-score" });
  await expect(rescore).toBeDisabled();
  await page.getByLabel("How will you get your first 10 customers?").fill("Walk into the 30 grooming salons nearest me and offer a free month, then ask for referrals.");
  await expect(rescore).toBeEnabled();
});
