import {test,expect} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}
import pt from '../src/locales/pt-PT.json' with {type:'json'}

for (const width of [320,375,390,430,768,820,1024,1280,1440]){
  test('navigation, weekly aims and private challenges at '+width,async({page})=>{
    await page.setViewportSize({width,height:width<360?660:850})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto('/?demo')
    await page.getByText(en.skip).click()
    const nav=page.locator('nav.dock')
    await expect(nav.getByRole('button')).toHaveCount(5)
    await expect(nav).toHaveCSS('position',width<=760?'fixed':'sticky')
    const sizes=await nav.locator('button').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect()))
    expect(sizes.every(box=>box.width>=44&&box.height>=44&&box.right<=width)).toBe(true)
    const activate=async(text:string)=>{
      const button=nav.getByRole('button',{name:text,exact:true})
      await button.click()
      await expect(button).toHaveAttribute('aria-current','page')
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
    for(const [lang,copy] of [['en',en],['pt-PT',pt]] as const){
      await page.locator('header select').selectOption(lang)
      await activate(copy.home)
      await activate(copy.collection)
      await activate(copy.missions)
      await page.screenshot({path:'test-results/quests-'+lang+width+'.png'})
      await page.locator('.trail section').last().locator('summary').click()
      if(lang==='en')await page.getByRole('button',{name:copy.pickAim}).click()
      await expect(page.getByText(copy.aimSaved)).toBeVisible()
      await page.getByRole('button',{name:copy.openGroup}).click()
      await expect(nav.locator('[aria-current]')).toHaveText(copy.friends)
      await page.goBack()
      await expect(nav.locator('[aria-current]')).toHaveText(copy.missions)
      await expect(page.locator('.chosenFlag')).toHaveText(copy.questPlanned)
      await activate(copy.profile)
      await page.screenshot({path:'test-results/profile-'+lang+width+'.png'})
      await page.getByRole('button',{name:copy.settings,exact:true}).click()
      await expect(page.getByLabel(copy.guidance)).toBeVisible()
      await activate(copy.friends)
    }
  })
}
test('a live portrait has no sample path or test controls',async({page})=>{
  const portrait=[1,2,3,4].map(d=>new Date(2025,0,d,8).getTime())
  await page.route('**/api/auth/hevy/session',r=>r.fulfill({json:{
    connected:true,total:4,page:0,reconcile_due:0,expires:Math.floor(Date.now()/1000)+3600,portrait,
  }}))
  await page.goto('/#connected')
  await page.getByText(en.skip).click()
  await expect(page.locator('.samples,[href*="demo"]')).toHaveCount(0)
  await expect(page.getByText(en.status)).toHaveCount(0)
  await page.locator('nav').getByText(en.profile).click()
  await page.getByRole('button',{name:en.settings,exact:true}).click()
  await page.getByRole('button',{name:en.liveControls}).click()
  await expect(page.getByRole('button',{name:en.disconnect})).toBeVisible()
})
