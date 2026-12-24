import { test, expect } from '@playwright/test'
import en from '../src/locales/en.json' with { type: 'json' }
import pt from '../src/locales/pt-PT.json' with { type: 'json' }

for (const width of [320,390,768,1440]) {
  test('Night Press sample at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:900})
    await page.emulateMedia({reducedMotion: 'reduce'})
    const api: string[] = []
    page.on('request', r=>{ if(r.url().includes('/api/')) api.push(r.method()) })
    await page.goto('/?demo')
    for (const [locale,copy] of [['en',en],['pt-PT',pt]] as const) {
      await page.getByRole('combobox').selectOption(locale)
      const click = (name:string) => page.getByRole('button',{name}).click()
      const fits = async () => expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      if (locale==='pt-PT') {
        await click(copy.home)
        await click(copy.again)
      }
      await fits()
      await click(copy.discover)
      await expect(page.getByRole('heading',{level:1})).toHaveText(copy.dawn)
      await fits()
      await page.screenshot({path:'test-results/reveal-'+locale+width+'.png',fullPage:true})
      await click(copy.enter)
      await expect(page.locator('.art svg')).toHaveCSS('animation-name','none')
      await fits()
      await page.screenshot({path:'test-results/home-'+locale+width+'.png',fullPage:true})
      await click(copy.viewAll)
      await click(copy.crown)
      await expect(page.getByRole('dialog')).toHaveAccessibleName(copy.crown)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button',{name:copy.crown})).toBeFocused()
      await fits()
      await click(copy.bolt)
      await expect(page.getByRole('dialog')).toContainText(copy.boltInfo)
      await click(copy.close)
      await click(copy.missions)
      await fits()
      await expect(page.getByRole('progressbar')).toHaveCount(3)
    }
    expect(api).toEqual([])
  })
}

test('skip, change samples, sparse days and empty history',async ({page})=>{
  await page.goto('/?demo')
  const click=(name:string)=>page.getByRole('button',{name}).click()
  await click(en.skip)
  await expect(page.getByRole('heading',{level:1})).toHaveText(en.dawn)
  for(const name of [en.night,en.weekend,en.freestyle]){
    await click(en.switchProfile)
    await click(en.discover)
    await expect(page.getByRole('heading',{level:1})).toHaveText(name)
  }
  for(const name of [en.forming,en.empty]){
    await click(en.switchProfile)
    await expect(page.getByRole('heading',{level:1})).toHaveText(name)
    await expect(page.getByText(en.discover)).toHaveCount(0)
  }
})

test('verified session uses local days, skips repeats and never persists history', async ({page})=>{
  const expires = Math.floor(Date.now()/1000)+3600
  const portrait = [1,2,3,4,4].map(d=>new Date(2025,0,d,7).getTime())
  await page.route('**/api/auth/hevy/session',r=>r.fulfill({json:{
    portrait,connected:true,total:5,page:0,reconcile_due:0,expires,
  }}))
  await page.goto('/#connected')
  await page.getByRole('button',{name:en.discover}).click()
  await expect(page.locator('.record b').first()).toHaveText('4')
  await page.reload()
  await expect(page.getByRole('button',{name:en.again})).toBeVisible()
  expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))).not.toContain(String(portrait[0]))
})

test('replays preserve historical credits, rank and the medal shelf',async ({page})=>{
  await page.goto('/?demo')
  await page.getByRole('button',{name:en.skip}).click()
  const panels = page.locator('.panels')
  const baseline = await panels.textContent()
  const replay = page.getByRole('button',{name:en.again})
  let count:string|undefined
  for (let i=0;i<3;i++) {
    await replay.click()
    await page.getByRole('button',{name:en.discover}).click()
    const stats=await page.locator('.record b').allTextContents()
    expect(stats.slice(0,2)).toEqual(['24','12'])
    count??=stats[2]
    expect(stats[2]).toBe(count)
    await page.getByRole('button',{name:en.enter}).click()
    await expect(replay).toBeVisible()
    expect(await panels.textContent()).toEqual(baseline)
    await page.getByRole('button',{name:en.collection,exact:true}).click()
    await page.getByRole('combobox',{name:en.filter}).selectOption('unlocked')
    await expect(page.locator('.shelf button')).toHaveCount(Number(count))
    await page.getByRole('button',{name:en.home}).click()
  }
})

test('weekly archive, matching periods, card credit and optional title',async ({page})=>{
  await page.goto('/?demo')
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).first().click()
  await page.getByText(en.skip,{exact:false}).first().click()
  await click(en.missions)
  await click(en.versus)
  await expect(page.getByText(en.matched)).toBeVisible()
  await click(en.weeklyCard)
  await expect(page.locator('.paper')).toContainText('125 XP')
  await expect(page.locator('.paper')).toContainText(en.echoWon)
  await click(en.past)
  await expect(page.getByRole('progressbar')).toHaveCount(3)
  await click(en.ahead)
  await expect(page.getByText(en.futureNote)).toBeVisible()
})

test('Freestyle stays on one line and pinning, motion and private settings work',async ({page})=>{
  await page.goto('/?demo')
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).first().click()
  for(let i=0;i<3;i++)await page.locator('.strip button').first().click()
  await page.locator('.ceremony button').first().click()
  await page.locator('.ceremony button').first().click()
  await expect(page.locator('h1')).toHaveText(en.freestyle)
  for(const width of [320,390,761,1024,1440,1600]){
    await page.setViewportSize({width,height:900})
    expect(await page.locator('h1').evaluate(h=>h.scrollWidth<=h.clientWidth+1&&h.clientHeight<=parseFloat(getComputedStyle(h).lineHeight)+1)).toBe(true)
  }
  await page.screenshot({path:'test-results/freestyle.png',fullPage:true})
  await click(en.collection)
  await expect(page.locator('.shelf button').first()).toHaveCSS('display','flex')
  await page.screenshot({path:'test-results/shelf.png',clip:{x:235,y:220,width:950,height:650}})
  await click(en.crown)
  await click(en.pin)
  await click(en.close)
  await click(en.profile)
  await expect(page.locator('.showcase')).toContainText(en.crown)
  await click(en.settings)
  await page.getByLabel(en.noMotion).check()
  await page.getByLabel(en.warm).check()
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/noMotion/)
  await expect(page.locator('html')).toHaveClass(/warm/)
})

test('historical credits, event stickers, seasonal stamps and private certificates',async ({page})=>{
  await page.goto('/?demo')
  await page.setViewportSize({width:360,height:850})
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).first().click()
  await page.locator('.ceremony button').last().click()
  await page.getByText(en.ledger,{exact:true}).click()
  await page.getByLabel(en.levelOnly).check()
  await expect(page.getByText(en.older)).toHaveCount(0)
  await click(en.collection)
  await click(en.crown)
  await click(en.certificate)
  await expect(page.getByRole('dialog')).toContainText(en.certNote)
  await click(en.close)
  await click(en.missions)
  await click(en.events)
  await expect(page.locator('.edition')).toContainText(en.soloRule)
  await page.locator('.pills').nth(1).getByText(en.ahead).click()
  await expect(page.locator('.edition')).toContainText(en.futureNote)
  await click(en.weeklyCard)
  await click(en.grit)
  await click(en.profile)
  await click(en.seasons)
  await expect(page.getByText(en.tourTitle)).toBeVisible()
  await click(en.missions)
  await click(en.weeklyCard)
  await expect(page.getByRole('button',{name:en.grit})).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})
