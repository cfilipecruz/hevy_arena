import {test,expect} from '@playwright/test'

test('public notices switch languages without a session on a narrow screen',async({page})=>{
  await page.setViewportSize({width:320,height:680})
  await page.goto('/privacy')
  await expect(page.getByRole('heading',{level:1})).toHaveText('Privacy in Hevy Arena')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('lang','pt-PT')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByText('English',{exact:true}).click()
  await expect(page.locator('html')).toHaveAttribute('lang','en')
})
