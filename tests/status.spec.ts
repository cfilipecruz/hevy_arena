import { test, expect } from '@playwright/test'
import en from '../src/locales/en.json' with { type: 'json' }
import pt from '../src/locales/pt-PT.json' with { type: 'json' }


test('unverified workout details withhold progression until a corrected read',async({page})=>{
  let pending=true
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,total:2,page:0,reconcile_due:0,expires:Math.floor(Date.now()/1000)+3600,
    unresolved:pending?2:0,portrait:pending?null:[1610000000000]
  }}))
  await page.goto('/#connected')
  await expect(page.getByRole('status')).toHaveText(en.visitIncomplete_other.replace('{{count}}','2'))
  await expect(page.getByText(en.visitEvidenceHelp)).toBeVisible()
  await expect(page.locator('.dock,.accountContent,.accountPending i')).toHaveCount(0)
  pending=false
  await page.getByText(en.visitRecheck).click()
  await page.getByRole('button',{name:en.skip}).click()
  await expect(page.locator('.dock')).toBeVisible()
  await expect(page.getByText(en.visitEvidenceHelp)).toHaveCount(0)
})
test('a settled in-memory portrait can survive an unchanged poll but never a replacement cookie',async({page})=>{
  await page.clock.install()
  const expiry=Math.floor(Date.now()/1000)+3600
  let polls=0
  await page.route('**/api/auth/hevy/session',route=>{
    const stamp=route.request().headers()['x-arena-current']
    polls++
    if(polls===2&&stamp==='client-a')return route.fulfill({status:204})
    if(polls===3&&stamp==='client-a')return route.fulfill({json:{connected:false}})
    return route.fulfill({json:{connected:true,continuity:'profile-a',expires:expiry,
      page:0,reconcile_due:0,total:1,portrait:[1600000000000],stamp:'client-a'}})
  })
  await page.goto('/#connected')
  await page.getByRole('button',{name:en.skip}).click()
  const menu=page.locator('.dock')
  await expect(menu).toBeVisible()
  await page.clock.fastForward(61000)
  await expect.poll(()=>polls).toBe(2)
  await expect(menu).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.clock.fastForward(61000)
  await expect(menu).toHaveCount(0)
  await expect(page.getByText(en.revoke)).toBeVisible()
})

test('only the same session keeps confirmed history during reconciliation',async({page})=>{
  await page.clock.install()
  const expires=Math.floor(Date.now()/1000)+3600
  let continuity='alpha'
  let syncing=false
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,continuity,expires,page:0,total:2,reconcile_due:Number(syncing),wait_seconds:60,
    portrait:syncing?null:[1600000000000,1600100000000]
  }}))
  await page.goto('/#connected')
  await page.getByRole('button',{name:en.skip}).click()
  await expect(page.locator('.dock')).toBeVisible()
  syncing=true
  await page.clock.fastForward(61000)
  await expect(page.getByText(en.visitStale)).toBeVisible()
  await expect(page.locator('.accountContent')).toHaveAttribute('inert','')
  await expect(page.locator('.dock')).toBeVisible()
  continuity='beta'
  await page.clock.fastForward(61000)
  await expect(page.getByText(en.pending)).toBeVisible()
  await expect(page.locator('.dock')).toHaveCount(0)
})
test('only approved diagnostic codes are shown', async ({ page }) => {
  await page.goto('/#failed-workouts-403')
  await expect(page.getByRole('alert')).toContainText('workouts-403')
  await page.goto('/#failed-token-private')
  await page.reload()
  await expect(page.getByText('token-private')).toHaveCount(0)
})

test('developer test removes the invitation from the URL and reports failed starts', async ({ page }) => {
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{connected:false}}))
  await page.route('**/api/auth/hevy/access', route => route.fulfill({json:{pilot:true,welcome:false}}))
  await page.route('**/api/auth/hevy/start', route => {
    expect(route.request().headers()['x-arena-consent']).toBe('sync')
    return route.fulfill({status:403})
  })
  await page.goto('/#test=' + 'a'.repeat(64))
  await expect(page.getByRole('button')).toHaveText(en.connect)
  expect(new URL(page.url()).hash).toBe('')
  await expect(page.getByRole('button')).toBeDisabled()
  await page.getByRole('checkbox').check()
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
  })
}

test('delayed reconciliation respects backoff and failed removal remains retryable',async({page})=>{
  let attempts=0
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,total:8,page:0,reconcile_due:1,wait_seconds:600,expires:Math.floor(Date.now()/1000)+3600
  }}))
  await page.route('**/api/auth/hevy/sync',route=>{
    attempts++
    return route.fulfill({json:{status:'retry'}})
  })
  let deletes=0
  await page.route('**/api/auth/hevy/disconnect',route=>route.fulfill({status:++deletes===1?503:204}))
  await page.goto('/#connected')
  await expect(page.getByRole('status')).toContainText(en.syncing)
  await expect(page.getByText(en.syncWait.split('{{')[0]!)).toBeVisible()
  expect(attempts).toBe(0)
  page.on('dialog',dialog=>dialog.accept())
  await page.getByRole('button',{name:en.disconnect}).click()
  await expect(page.getByRole('alert')).toHaveText(en.eraseProblem)
  await expect(page.getByText(en.complete,{exact:false})).toHaveCount(0)
  await page.getByRole('button',{name:en.disconnect}).click()
  await expect(page.getByRole('status')).toContainText(en.deleted)
})

test('only server state enables sync and confirmed erasure', async ({ page }) => {
  let synced = false
  let erased = false
  await page.route('**/api/auth/hevy/session', route => route.fulfill({ json: {
    connected: !erased, page: synced ? 0 : 1, total: synced ? 2 : 0, expires: 1900000000,
  } }))
  await page.route('**/api/auth/hevy/sync', route => {
    synced = true
    return route.fulfill({ json: { status: 'complete' } })
  })
  await page.route('**/api/auth/hevy/disconnect', route => {
    erased = true
    return route.fulfill({ status: 204 })
  })
  await page.goto('/#connected')
  await expect(page.getByRole('status')).toHaveText(en.complete + ' 2')
  await page.reload()
  await expect(page.getByRole('button', { name: en.disconnect })).toBeVisible()
  page.once('dialog', d => d.accept())
  await page.getByRole('button', { name: en.disconnect }).click()
  await expect(page.getByRole('status')).toContainText(en.deleted)
  expect(erased).toBe(true)
  await page.goto('/#connected')
  await page.reload()
  await expect(page.getByText(en.connected)).toHaveCount(0)
})

test('local Worker runs the D1 cleanup job', async ({ request }) => {
  const response = await request.get('/cdn-cgi/local/scheduled')
  expect(response.ok()).toBe(true)
  expect(await response.text()).not.toContain('exception')
})

test('local Worker rejects unsigned webhook requests', async ({ request }) => {
  const response = await request.post('/api/webhooks/hevy', { data: { type: 'workout.created' } })
  expect(response.status()).toBe(401)
  expect(response.headers()['cache-control']).toBe('no-store')
})

test('a completed backfill still checks due events and updates the total', async ({ page }) => {
  let checks = 0
  await page.route('**/api/auth/hevy/session', route => route.fulfill({ json: {
    connected: true, page: 0, reconcile_due: checks ? 0 : 1, total: checks ? 1 : 2, expires: 1900000000,
  } }))
  await page.route('**/api/auth/hevy/sync', route => {
    checks++
    return route.fulfill({ json: { status: 'complete' } })
  })
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText(en.complete + ' 1')
  expect(checks).toBe(1)
})

test('phone entry keeps invitations and real sessions separate from the sample',async({page})=>{
  await page.setViewportSize({width:320,height:640})
  await page.route('**/api/auth/hevy/access',r=>r.fulfill({json:{pilot:true,welcome:false}}))
  await page.route('**/api/auth/hevy/session',r=>r.fulfill({json:{connected:false}}))
  await page.goto('/')
  await page.locator('a[href="?connect"]').click()
  await expect(page.getByText(en.pilotScope)).toBeVisible()
  const input=page.locator('.entryCode input')
  const submit=page.getByRole('button',{name:en.connect})
  await input.fill('https://unrelated.invalid/#test='+'e'.repeat(64))
  await page.getByRole('checkbox').check()
  await expect(submit).toBeDisabled()
  await input.fill(new URL(page.url()).origin+'/#test='+'e'.repeat(64))
  await expect(submit).toBeEnabled()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  expect(await page.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).not.toContain('e'.repeat(64))
  await page.goto('/?privacy')
  await expect(page.getByText(en.entryStorage)).toBeVisible()
  await expect(page.locator('.samples,.entryConsent')).toHaveCount(0)
})
