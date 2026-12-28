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
  await page.locator('.intro-main input[autocomplete="name"]').fill("Azizbek");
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
    await page.locator('.feedback-stars button').nth(3).click();
    await page.locator('.feedback-submit').click();
    await expect(page.locator('.feedback-saved')).toContainText('4 / 5');
    await page.reload();
    await expect(page.locator('.feedback-saved')).toContainText('4 / 5');
    await page.locator('.bst-admission-primary').first().click();
    const modal=page.getByRole('dialog');
    await modal.locator('input[autocomplete="name"]').fill('Karimov Azizbek');
    await modal.locator('input[type=date]').fill('2010-05-15');
    const dropdowns=modal.locator('select');
    await dropdowns.nth(0).selectOption(grade===9?'city':'region');
    await dropdowns.nth(1).selectOption(grade===9?'public':'private');
    await dropdowns.nth(2).selectOption({index:1});
    await modal.locator('input[type=checkbox]').check();
    await modal.locator('button[type=submit]').click();
    await expect(modal.locator('.success-icon')).toBeVisible();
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

for (const target of ['auth', 'session'] as const) {
  for (const failure of ['offline', '503'] as const) {
    test(`${target} ${failure} preserves the active test and resumes after retry`, async ({page}) => {
      await login(page, 30 + (target === 'session' ? 2 : 0) + (failure === '503' ? 1 : 0));
      await page.locator('.intro-main .btn-primary').click();
      await page.locator('.option-card').first().click();
      await expect(page.locator('.quiz-next .btn-primary')).toBeEnabled();
      const id = await page.evaluate(() => localStorage.getItem('bst-active-session'));
      expect(id).toBeTruthy();
      const pattern = target === 'auth' ? '**/api/auth/me' : `**/api/tests/sessions/${id}`;
      await page.route(pattern, route => failure === 'offline' ? route.abort('failed') : route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Server unavailable'})}));
      await page.reload();
      await expect(page.locator('.test-page [role="alert"]')).toBeVisible();
      await expect(page).toHaveURL(/\/test$/);
      expect(await page.evaluate(() => localStorage.getItem('bst-active-session'))).toBe(id);
      await expect(page.locator('.intro-main')).toHaveCount(0);
      await page.unroute(pattern);
      await page.locator('.test-page .btn-primary').click();
      await expect(page.locator('.quiz-question')).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem('bst-active-session'))).toBe(id);
      await page.locator('.quiz-topline .back-link').click();
      await expect(page.locator('.option-card.chosen')).toHaveCount(1);
    });
  }
}

test('confirmed expired authentication still redirects to login', async ({page}) => {
  await login(page, 35);
  await page.locator('.intro-main .btn-primary').click();
  await expect(page.locator('.quiz-question')).toBeVisible();
  await page.route('**/api/auth/me', route => route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({error:'Please sign in'})}));
  await page.reload();
  await expect(page).toHaveURL(/\/login/);
  expect(await page.evaluate(() => localStorage.getItem('bst-active-session'))).toBeNull();
});

test('temporary auth failure preserves the signed-in header during navigation', async ({page}) => {
  await login(page, 36);
  await expect(page.locator('.header-login')).toHaveAttribute('href', '/dashboard');
  await page.locator('.brand').click();
  await expect(page).toHaveURL(/\/$/);
  await page.route('**/api/auth/me', route => route.fulfill({status:503,contentType:'application/json',body:'{}'}));
  await page.locator('.header-cta').click();
  await expect(page.locator('.test-page [role="alert"]')).toBeVisible();
  await expect(page.locator('.header-login')).toHaveAttribute('href', '/dashboard');
  await page.unroute('**/api/auth/me');
  await page.locator('.test-page .btn-primary').click();
  await expect(page.locator('.grade-option')).toHaveCount(7);
});

test('failed answer save cannot advance or lose a previously saved answer', async ({page}) => {
  await login(page, 37)
  await page.locator('.intro-main .btn-primary').click()
  const answers=page.locator('.option-card')
  const next=page.locator('.quiz-next .btn-primary')
  const path='**/api/tests/sessions/*/answers'
  await page.route(path, route=>route.abort())
  await answers.first().click()
  await expect(page.locator('.test-page [role=alert]')).toBeVisible()
  await expect(next).toBeDisabled()
  await page.unroute(path)
  await answers.first().click()
  await expect(next).toBeEnabled()
  await page.route(path, route=>route.abort())
  await answers.nth(1).click()
  await expect(page.locator('.test-page [role=alert]')).toBeVisible()
  await expect(answers.first()).toHaveClass(/chosen/)
  await expect(answers.nth(1)).not.toHaveClass(/chosen/)
})

test('mobile student resumes through the dashboard and gets a profile when dual study is unavailable',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await login(page,38)
  await page.locator('.intro-main select').selectOption('dual')
  await page.locator('.intro-main .btn-primary').click()
  const current=await (await page.request.get('/api/tests/current')).json()
  await page.locator('.option-card').first().click()
  await expect(page.locator('.quiz-next .btn-primary')).toBeEnabled()
  await page.locator('.quiz-topline .back-link').click()
  await expect(page).toHaveURL(/dashboard$/)
  await page.evaluate(()=>localStorage.removeItem('bst-active-session'))
  await page.locator('.saved-row a[href="/test"]').first().click()
  await expect(page.locator('.quiz-question')).toBeVisible()
  for(let i=1;i<current.questions.length;i++){
    await page.locator('.option-card').first().click()
    await page.locator('.quiz-next .btn-primary').click()
  }
  await expect(page.locator('.results-hero')).toBeVisible()
  await expect(page.locator('.radar-chart canvas').first()).toBeVisible()
  await expect(page.locator('.recommendation-card')).toHaveCount(0)
  await expect(page.locator('.empty-card').first()).toContainText('дуальная')
})
