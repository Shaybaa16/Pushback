import { expect, type Page } from "@playwright/test";

/** Opens the example picker and picks one. Clicks again only if the first click beat hydration. */
export async function pickExample(page: Page, name: string) {
  const trigger = page.getByRole("button", { name: "Try an example" });
  await expect(async () => {
    if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true", { timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  await page.getByRole("button", { name }).click();
}
