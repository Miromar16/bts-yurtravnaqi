import { test, expect, type Page } from "@playwright/test";
const bridge = "bst-e2e-only-bridge-secret-not-for-real-use-123456789";
test("home catalog displays all eight programs and both intake filters", async ({
  page,
}) => {
  await page.goto("/#directions");
  await expect(
    page.locator(".all-directions-grid .bst-program-card"),
  ).toHaveCount(8);
  const filters = page.locator(".bst-intake-filter button");
  await filters.nth(1).click();
  await expect(
    page.locator(".all-directions-grid .bst-program-card"),
  ).toHaveCount(4);
  await filters.nth(2).click();
  await expect(
    page.locator(".all-directions-grid .bst-program-card"),
  ).toHaveCount(4);
  await filters.nth(0).click();
  await expect(
    page.locator(".all-directions-grid .bst-program-card"),
  ).toHaveCount(8);
});
async function login(page: Page, identity: number) {
  const headers = { "x-bst-bot-secret": bridge };
  const contact = await page.request.post("/api/telegram/bot/contact", {
    headers,
    data: {
      telegramId: String(900000000 + identity),
      phone: `+99890123${String(identity).padStart(4, "0")}`,
    },
  });
  expect(contact.status()).toBe(200);
  const { code } = await contact.json();
  const verified = await page.request.post("/api/telegram/bot/otp/verify", {
    headers,
    data: { telegramId: String(900000000 + identity), code },
  });
  expect(verified.status()).toBe(200);
  const { token } = await verified.json();
  await page.goto(identity===9?`/test?bst_login=${token}&lang=ru`:`/test#bst_login=${token}&lang=ru`);
  await expect(page.locator(".grade-option")).toHaveCount(7);
  await expect(page).not.toHaveURL(/bst_login=/);
}
for (const grade of [9, 11]) {
  test(`verified student completes grade ${grade} assessment and renders radar`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await login(page, grade);
    await page
      .locator(".grade-option")
      .filter({
        has: page.locator("strong", { hasText: new RegExp(`^${grade}$`) }),
      })
      .click();
    const current = await (await page.request.get("/api/tests/current")).json();
    await page.locator(".intro-main .btn-primary").click();
    for (let i = 0; i < current.questions.length; i++) {
      await expect(page.locator(".option-card").first()).toBeVisible();
      await page.locator(".option-card").first().click();
      await expect(page.locator(".quiz-next .btn-primary")).toBeEnabled();
      await page.locator(".quiz-next .btn-primary").click();
    }
    await expect(page).toHaveURL(/\/results\//);
    await expect(page.locator(".results-hero")).toBeVisible();
    await expect(page.locator(".recommendation-card").first()).toBeVisible();
    expect(
      await page.locator(".recommendation-card").count(),
    ).toBeLessThanOrEqual(5);
    const canvas = page.locator(".radar-chart canvas").first();
    await expect(canvas).toBeVisible();
    expect(
      await canvas.evaluate(
        (element: HTMLCanvasElement) => element.width > 0 && element.height > 0,
      ),
    ).toBe(true);
    if (grade === 9)
      await page
        .locator(".radar-chart")
        .screenshot({ path: ".cache/radar-after-upgrade.png" });
    expect(errors).toEqual([]);
  });
}
test("anonymous browser is sent to login and cannot access admin operations", async ({
  page,
  request,
}) => {
  await page.goto("/test");
  await expect(page).toHaveURL(/\/login/);
  expect((await request.get("/api/admin/dashboard")).status()).toBe(401);
});
test("isolated server does not expose demo SMS codes", async ({ request }) => {
  expect(
    (
      await request.post("/api/auth/phone/request", {
        headers: {"x-bst-request":"1"},
        data: { phone: "+998909999999" },
      })
    ).status(),
  ).toBe(503);
});
test("language switch preserves the selected answer", async ({ page }) => {
  await login(page, 15);
  await page.locator(".intro-main .btn-primary").click();
  await page.locator(".option-card").first().click();
  await expect(page.locator(".option-card.chosen")).toHaveCount(1);
  for (const language of ["EN", "RU", "UZ"]) {
    await page
      .locator(".header-actions .lang-switch button")
      .getByText(language, { exact: true })
      .click();
    await expect(page.locator(".option-card.chosen")).toHaveCount(1);
    await expect(page.locator(".quiz-question h1")).not.toBeEmpty();
  }
});
