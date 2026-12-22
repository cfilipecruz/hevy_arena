import { test, expect } from '@playwright/test'
import en from '../src/locales/en.json' with { type: 'json' }
import pt from '../src/locales/pt-PT.json' with { type: 'json' }

test('only approved diagnostic codes are shown', async ({ page }) => {
  await page.goto('/#failed-workouts-403')
  await expect(page.getByRole('alert')).toContainText('workouts-403')
  await page.goto('/#failed-token-private')
  await page.reload()
  await expect(page.getByText('token-private')).toHaveCount(0)
})

test('developer test removes the invitation from the URL and reports failed starts', async ({ page }) => {
  await page.route('**/api/auth/hevy/start', route => route.fulfill({ status: 403 }))
  await page.goto('/#test=' + 'a'.repeat(64))
  await expect(page.getByRole('button')).toHaveText(en.connect)
  expect(new URL(page.url()).hash).toBe('')
  await page.getByRole('button').click()
  await expect(page.getByRole('alert')).toHaveText(en.failed)
})

test('Worker serves JSON and isolates missing routes', async ({ request }) => {
  const health = await request.get('/api/health')
  expect(await health.json()).toEqual({ service: 'hevy-arena', status: 'ok' })
  expect((await request.get('/api/missing')).status()).toBe(404)
})

for (const width of [320, 768, 1440]) {
  test('language persists at width ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const response = await page.goto('/')
    expect(response?.headers()['content-security-policy']).toContain("frame-ancestors 'none'")
    await expect(page.getByRole('heading')).toHaveText(en.tagline)
    await page.keyboard.press('Tab')
    await expect(page.getByRole('combobox')).toBeFocused()
    await page.getByLabel(en.language).selectOption('pt-PT')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT')
    await expect(page.getByRole('heading')).toHaveText(pt.tagline)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.screenshot({ path: 'test-results/status-' + width + '.png', fullPage: true })
  })
}
