import { expect, test, type Page } from "@playwright/test";
import { pickExample } from "./helpers";

// Free rules + paywall (plan step 8). Mock AI; real Supabase (one anonymous user per test).

const OFFER = "What are you selling, and to whom?";
const CHANNEL = "How will you get your first 10 customers?";
const field = (page: Page, label: string) => page.getByLabel(label).filter({ visible: true });

async function tryExample(page: Page, name: string) {
  await page.goto("/");
  await pickExample(page, name);
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await page.waitForURL(/\/p\//);
  await expect(page.getByTestId("test-this-week")).toBeVisible();
}

async function rescore(page: Page, channel: string) {
  await field(page, CHANNEL).fill(channel);
  await page.getByRole("button", { name: "Revise and re-score" }).click();
}

test("all 3 examples in a row never open the paywall (G1)", async ({ page }) => {
  for (const name of ["An AI meal planner", "Invoicing for freelance designers", "A tool for dental clinics"]) {
    await tryExample(page, name);
    await expect(page.getByTestId("paywall")).toHaveCount(0);
  }
});

test("the 2nd re-score opens the paywall, and the edit survives a refresh", async ({ page }) => {
  await page.goto("/");
  await field(page, OFFER).fill("A booking tool for independent dog groomers in Manchester, $20 a month.");
  await field(page, CHANNEL).fill("Walk into the 30 grooming salons nearest me and offer a free month.");
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await page.waitForURL(/\/p\//);
  await expect(page.getByTestId("test-this-week")).toBeVisible();

  // Re-score 1: free.
  await rescore(page, "Walk into the 30 grooming salons nearest me, offer a free month, and ask for referrals.");
  await expect(page.getByText("Next re-score is Pro.")).toBeVisible();
  await expect(page.getByTestId("paywall")).toHaveCount(0);

  // Re-score 2: paywall.
  const blocked = "Call the 30 grooming salons nearest me, then visit the 10 that pick up, with a printed one-pager.";
  await rescore(page, blocked);
  const paywall = page.getByTestId("paywall");
  await expect(paywall).toBeVisible();
  await expect(paywall.getByRole("heading", { name: "Keep sharpening this plan." })).toBeVisible();
  await expect(paywall.getByText("$19/month, cancel anytime.")).toBeVisible();
  await expect(paywall.getByTestId("score-delta-strip")).toBeVisible();

  // "Not now" closes it; the critique and the edit stay.
  await paywall.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByTestId("paywall")).toHaveCount(0);
  await expect(field(page, CHANNEL)).toHaveValue(blocked);
  await expect(page.getByRole("navigation", { name: "Versions of this plan" })).toBeVisible();

  // The draft is saved on the plan: it survives a refresh (spec 3.4, acceptance 5).
  await page.reload();
  await expect(field(page, CHANNEL)).toHaveValue(blocked);
  await expect(page.getByRole("navigation", { name: "Versions of this plan" }).getByRole("button")).toHaveCount(2);
});

test("a second plan of their own opens the paywall (new_plan); examples still work", async ({ page }) => {
  await page.goto("/");
  await field(page, OFFER).fill("Weekly meal prep for shift nurses at Leeds General Infirmary, £45 a week.");
  await field(page, CHANNEL).fill("Put flyers in the staff room and ask the ward managers I know to share it.");
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await page.waitForURL(/\/p\//);
  await expect(page.getByTestId("test-this-week")).toBeVisible();

  await page.goto("/");
  await field(page, OFFER).fill("A bookkeeping service for Etsy sellers in the UK, £60 a month, books closed monthly.");
  await field(page, CHANNEL).fill("Message 50 sellers in three UK Etsy seller Facebook groups this week.");
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  const paywall = page.getByTestId("paywall");
  await expect(paywall).toBeVisible();
  await expect(paywall.getByRole("heading", { name: "Pro lets you test every plan." })).toBeVisible();
  await paywall.getByRole("button", { name: "Not now" }).click();
  // The typed text is still in the form.
  await expect(field(page, CHANNEL)).toHaveValue(/Etsy seller Facebook groups/);

  // Unchanged examples are still free (rule 1).
  await tryExample(page, "Invoicing for freelance designers");
  await expect(page.getByTestId("paywall")).toHaveCount(0);
});
