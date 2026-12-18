import { test } from "@playwright/test";
import { pickExample } from "./helpers";
const DIR = "C:/Users/idree/AppData/Local/Temp/claude/s/748363141280/scratchpad/shots";
test("shots", async ({ page }, info) => {
  const w = info.project.name;
  await page.goto("/");
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${DIR}/${w}-landing.png`, fullPage: true });
  await page.goto("/signin");
  await page.screenshot({ path: `${DIR}/${w}-signin.png` });
  await page.goto("/");
  await pickExample(page, "A tool for dental clinics");
  await page.getByRole("button", { name: "Pressure-test my plan" }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${DIR}/${w}-loading.png` });
  await page.waitForURL(/\/p\//, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${DIR}/${w}-plan.png`, fullPage: true });
});
