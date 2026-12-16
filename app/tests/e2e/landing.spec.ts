import { expect, test } from "@playwright/test";

test("landing page shows the headline", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your go-to-market plan, pressure-tested." }),
  ).toBeVisible();
});
