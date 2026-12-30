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
      const button=(text===en.profile||text===pt.profile?page:nav).getByRole('button',{name:text,exact:true})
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
      await activate(copy.seasons)
      await activate(copy.profile)
      await page.screenshot({path:'test-results/profile-'+lang+width+'.png'})
      await page.getByRole('button',{name:copy.settings,exact:true}).click()
      await expect(page.getByLabel(copy.guidance)).toBeVisible()
      await activate(copy.friends)
    }
  })
}
test('callback wins over demo during pending sync, failure, empty history and expiry',async({page})=>{
  let state:'pending'|'failed'|'empty'|'expired'='pending'
  let samples=0
  await page.route('**/api/medals/example/**',route=>{
    samples++
    return route.abort()
  })
  await page.route('**/api/auth/hevy/session',route=>{
    if(state==='failed')return route.fulfill({status:503})
    return route.fulfill({json:{
      connected:true,total:0,page:0,reconcile_due:0,
      expires:Math.floor(Date.now()/1000)+(state==='expired'?-1:600),
      portrait:state==='pending'?null:[]
    }})
  })
  const demo=page.locator('.samples,.demoTools')
  await page.goto('/?demo#connected')
  await expect(page.getByText(en.pending)).toBeVisible()
  await expect(demo).toHaveCount(0)
  state='failed'
  await page.reload()
  await expect(page.getByRole('alert')).toHaveText(en.syncProblem)
  await expect(demo).toHaveCount(0)
  state='empty'
  await page.getByText(en.retry,{exact:true}).click()
  await expect(page.getByRole('heading',{name:en.empty,exact:true})).toBeVisible()
  await expect(demo).toHaveCount(0)
  state='expired'
  await page.goto('/?demo#connected')
  await expect(page.getByText(en.revoke)).toBeVisible()
  await expect(demo).toHaveCount(0)
  expect(samples).toBe(0)
  await page.goto('/?demo')
  await expect(page.locator('.samples')).toContainText(en.showSample)
})

test('a live portrait has no sample path or test controls',async({page})=>{
  const portrait=[1,2,3,4].map(d=>new Date(2025,0,d,8).getTime())
  await page.route('**/api/auth/hevy/session',r=>r.fulfill({json:{
    connected:true,total:4,page:0,reconcile_due:0,expires:Math.floor(Date.now()/1000)+3600,portrait,
  }}))
  await page.goto('/#connected')
  await page.getByText(en.skip).click()
  await expect(page.locator('.samples,[href*="demo"]')).toHaveCount(0)
  await expect(page.getByText(en.status)).toHaveCount(0)
  await page.locator('.avatarJump').click()
  await page.getByRole('button',{name:en.settings,exact:true}).click()
  await page.getByRole('button',{name:en.liveControls}).click()
  await expect(page.getByRole('button',{name:en.disconnect})).toBeVisible()
})

test('home opens specific awards and rank titles stay separate from promotion',async({page})=>{
  await page.goto('/?demo')
  await page.getByText(en.skip).click()
  for(const reward of ['.nextPin','.mini:not(.nextPin)']){
    const shortcut=page.locator('.reward '+reward)
    const name=await shortcut.locator('b').innerText()
    await shortcut.click()
    await expect(page.getByRole('dialog')).toContainText(name)
    await page.keyboard.press('Escape')
    await page.locator('.dock button').first().click()
  }
  await page.locator('.levelPanel button.link').first().click()
  const current=page.locator('.promotion [aria-current]')
  const rank=await current.locator('h2').innerText()
  await page.locator('.promotion button').first().click()
  await expect(page.locator('.showcase strong').first()).toHaveText(en.rookie)
  await expect(current.locator('h2')).toHaveText(rank)
  await page.locator('.pageTabs button').first().click()
  for(let n=0;n<3;n++){
    await page.locator('.freeSpot').nth(n).click()
    await expect(page.locator('.customize select').nth(n+1)).toBeFocused()
    await page.locator('.wardrobe summary').click()
  }
})

test('home opens the shown quest and switches to the earned recap',async({page})=>{
  await page.goto('/?demo')
  await page.getByText(en.skip).click()
  const objective=page.locator('.objective')
  const title=await objective.locator('h2').innerText()
  await expect(page.getByRole('button',{name:en.again})).toHaveCount(0)
  await objective.locator('button').click()
  const feature=page.locator('.featureQuest')
  await expect(feature).toBeFocused()
  await expect(feature.locator('h2')).toHaveText(title)
  await expect(feature.locator('details')).toHaveAttribute('open','')
  await page.getByRole('button',{name:en.demoWeek}).click()
  for(let i=0;i<3;i++)await page.getByRole('button',{name:en.demoDay}).click()
  await page.locator('.dock button').first().click()
  await expect(objective).toContainText(en.weekWon)
  await expect(objective).toContainText('135 XP')
  await objective.locator('button').click()
  await expect(page.locator('.quests .paper')).toBeFocused()
  await expect(page.locator('.recapGoals>div')).toHaveCount(3)
  await expect(page.locator('.recapGoals')).toHaveAttribute('open','')
})

test('avatar, title and featured medals can be changed independently',async({page})=>{
  await page.goto('/?demo')
  await page.getByText(en.skip).click()
  const profile=page.locator('.avatarJump')
  const image=()=>profile.locator('svg').innerHTML()
  const original=await image()
  await profile.click()
  const banner=page.locator('.showcase')
  const portrait=page.locator('.avatarPicker select')
  const personality=await banner.locator('.portraitName').innerText()
  const initial=await banner.locator('.careerLine strong').innerText()
  expect((await banner.locator('.careerLine').innerText()).split(initial)).toHaveLength(2)
  await page.locator('.wardrobe summary').click()
  await portrait.selectOption({index:1})
  const chosen=await portrait.inputValue()
  const preview=await image()
  expect(preview).not.toEqual(original)
  await page.locator('.customize select').first().selectOption('rookie')
  await expect(banner.locator('.careerLine strong')).toHaveText(en.rookie)
  await expect(banner.locator('.portraitName')).toHaveText(personality)
  await expect(page.locator('.freeSpot')).toHaveCount(3)
  expect(await image()).toEqual(preview)
  await page.reload()
  await page.getByText(en.skip).click()
  await profile.click()
  await page.locator('.wardrobe summary').click()
  await expect(portrait).toHaveValue(chosen)
  await portrait.selectOption('')
  expect(await image()).toEqual(original)
})
