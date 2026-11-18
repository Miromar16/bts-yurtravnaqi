import {test,expect} from '@playwright/test'
for(const grade of [9,11]){
 test(`student can complete ${grade}-grade test and see results`,async({page})=>{
  await page.goto('/test')
  await expect(page.locator('.grade-card')).toHaveCount(2)
  await page.getByRole('button',{name:new RegExp(`^${grade} `)}).click()
  await page.locator('.intro-main .btn-primary').click()
  await expect(page.locator('.option-card')).not.toHaveCount(0)
  for(let i=0;i<30;i++){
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
