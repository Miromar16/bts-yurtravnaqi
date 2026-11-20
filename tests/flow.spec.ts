import {test,expect} from '@playwright/test'
for(const grade of [9,11]){
 test(`student can complete ${grade}-grade test and see results`,async({page})=>{
  await page.goto('/test')
  await expect(page.locator('.grade-card')).toHaveCount(2)
  await page.getByRole('button',{name:new RegExp(`^${grade} `)}).click()
  await page.locator('.intro-main .btn-primary').click()
  await expect(page.locator('.option-card')).not.toHaveCount(0)
  for(let i=0;i<15;i++){
   await page.locator('.option-card').first().click()
   await expect(page.locator('.quiz-next .btn-primary')).toBeEnabled()
   await page.locator('.quiz-next .btn-primary').click()
  }
  await expect(page).toHaveURL(/\/results\//)
  await expect(page.locator('.results-hero')).toBeVisible()
  const count=await page.locator('.recommendation-card').count()
  expect(count).toBeGreaterThan(0)
  expect(count).toBeLessThanOrEqual(5)
 })
}
test('unauthenticated user cannot access admin operations',async({request})=>{
 const res=await request.get('http://localhost:3000/api/admin/dashboard')
 expect(res.status()).toBe(401)
})

test('phone-only sign-in requests a one-time code instead of a password',async({page})=>{
 await page.goto('/login')
 await expect(page.locator('input[type="password"]')).toHaveCount(0)
 await page.locator('.auth-phone-field input').fill('901234567')
 await page.getByRole('button',{name:/Kod oliş|Kod olish/i}).click()
 await expect(page.locator('.auth-otp-input')).toBeVisible()
 await expect(page.locator('.auth-demo-hint')).toContainText('BST LOCAL OTP')
})


test('language switch preserves the selected answer',async({page})=>{
 await page.goto('/test')
 await page.locator('.intro-main .btn-primary').click()
 await page.locator('.option-card').first().click()
 await expect(page.locator('.option-card.chosen')).toHaveCount(1)
 await page.locator('.header-actions .lang-switch button').getByText('EN').click()
 await expect(page.locator('.quiz-question h1')).toContainText('Which task')
 await expect(page.locator('.option-card.chosen')).toHaveCount(1)
 await page.locator('.header-actions .lang-switch button').getByText('RU').click()
 await expect(page.locator('.quiz-question h1')).toContainText('Какое задание')
 await expect(page.locator('.option-card.chosen')).toHaveCount(1)
 await page.locator('.header-actions .lang-switch button').getByText('UZ').click()
 await expect(page.locator('.quiz-question h1')).toContainText('Qaysi')
 await expect(page.locator('.option-card.chosen')).toHaveCount(1)
})
