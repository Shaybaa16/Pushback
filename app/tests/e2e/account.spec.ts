import { expect, test, type Page } from "@playwright/test";
import { pickExample } from "./helpers";

// Steps 9–13 surfaces that run without email, Stripe or PostHog keys. Mock AI; real Supabase.

const field = (page: Page, label: string) => page.getByLabel(label).filter({ visible: true });

async function firstPlan(page: Page) {
  await page.goto("/");
  await field(page, "What are you selling, and to whom?").fill(
    "Bookkeeping for independent coffee shops in Bristol, £150 a month, done by me.",
  );
  await field(page, "How will you get your first 10 customers?").fill(
    "Visit the 40 independent coffee shops in Bristol and offer a free first month.",
  );
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await page.waitForURL(/\/p\//);
  await expect(page.getByTestId("test-this-week")).toBeVisible();
}

test("the header's Sign in opens the email-code page, which checks the address", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/signin$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Send me a code" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Enter a valid email address." })).toBeVisible();
});

test("My plans without a session goes to Sign in", async ({ page }) => {
  await page.goto("/plans");
  await expect(page).toHaveURL(/\/signin$/);
});

test("export is Pro: the locked buttons open the paywall with the email step", async ({ page }) => {
  await firstPlan(page);
  await page.getByRole("button", { name: /Copy as Markdown/ }).click();
  const paywall = page.getByTestId("paywall");
  await expect(paywall.getByRole("heading", { name: "Take your plan with you." })).toBeVisible();
  await expect(paywall.getByLabel("Email")).toBeVisible();
  await expect(paywall.getByRole("button", { name: "Upgrade to Pro" })).toBeDisabled();
  await paywall.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByTestId("paywall")).toHaveCount(0);
});

test("an anonymous visitor's plan shows in My plans, with scores and a trend line", async ({ page }) => {
  await firstPlan(page);
  await page.goto("/plans");
  await expect(page.getByRole("heading", { name: "My plans" })).toBeVisible();
  const list = page.getByTestId("plan-list");
  await expect(list.getByRole("link")).toHaveCount(1);
  await expect(list.getByText(/Bookkeeping for independent coffee shops/)).toBeVisible();
  await expect(list.getByTestId("sparkline")).toBeVisible();
  await list.getByRole("link").click();
  await expect(page).toHaveURL(/\/p\//);
});

test("the print view is Pro only", async ({ page }) => {
  await firstPlan(page);
  await page.goto(`${page.url()}/print`);
  await expect(page.getByRole("heading", { name: "The print view is part of Pro." })).toBeVisible();
});

test("hitting the hourly limit shows when to try again (429)", async ({ page }) => {
  const retryAt = new Date(Date.now() + 25 * 60_000).toISOString();
  await page.route("**/api/critique", (route) =>
    route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ error: "rate_limited", retryAt }) }),
  );
  await page.goto("/");
  await pickExample(page, "An AI meal planner");
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await expect(page.getByText("You've hit the hourly limit.")).toBeVisible();
  await expect(page.getByText(/Try again at \d{1,2}:\d{2}/)).toBeVisible();
});

test("when Supabase refuses a new visitor (its hourly cap), the page says so and keeps the text", async ({ page }) => {
  await page.route("**/auth/v1/signup*", (route) =>
    route.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({ code: "over_request_rate_limit", message: "Request rate limit reached" }),
    }),
  );
  await page.goto("/");
  await pickExample(page, "An AI meal planner");
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await expect(page.getByText("You've hit the hourly limit.")).toBeVisible();
  await expect(page.getByText("Your plan is saved, so try again.")).toHaveCount(0);
  await expect(page.getByText("Your text is still here, so try again.")).toHaveCount(0);
  await expect(field(page, "What are you selling, and to whom?")).not.toHaveValue("");
});
