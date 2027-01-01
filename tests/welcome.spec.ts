import { expect, test } from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}

test('five welcome screens handle sparse sync, save failure, home and muted returns',async({page})=>{
  await page.setViewportSize({width:320,height:740})
  const now=Math.floor(Date.now()/1000)
  const welcome={mode:'first',settings:{welcome:true,summary:true,celebrate:false},version:0,guard:'test',day:1,revision:0,changes:{}}
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,zone:'UTC',page:0,total:0,reconcile_due:0,expires:now+600,
    connectedAt:now-3600,portrait:[],welcome
  }}))
  let calls=0
  await page.route('**/api/auth/hevy/welcome',route=>{
    if(++calls===1)return route.fulfill({status:503})
    welcome.mode='home'
    welcome.version++
    return route.fulfill({status:204})
  })
  await page.goto('/#connected')
  const panel=page.locator('section.ceremony')
  await expect(panel).toContainText('1 / 5')
  await expect(page.locator('html')).toHaveClass(/quietAwards/)
  await expect(panel.locator('.art .medal').first()).toHaveCSS('animation-name','none')
  await expect(panel.getByRole('heading').first()).toBeFocused()
  const advance=panel.getByRole('button',{name:en.visitContinue})
  await advance.click()
  await expect(panel).toContainText(en.empty)
  await panel.getByRole('button',{name:en.visitBack}).click()
  for(let n=1;n<5;n++){
    await advance.click()
    await expect(panel).toContainText((n+1)+' / 5')
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  }
  await panel.getByRole('button',{name:en.acceptQuest}).click()
  await expect(panel.getByRole('alert')).toBeVisible()
  await panel.getByRole('button',{name:en.acceptQuest}).click()
  await expect(page.locator('.dock')).toBeVisible()
  await page.reload()
  await expect(page.locator('.dock')).toBeVisible()
  welcome.mode='return'
  welcome.changes={recent:0,adjusted:true,xp:-100,medals:0,discoveries:0,quests:0,rewards:0,seasons:0,level:0}
  await page.reload()
  await expect(panel).toContainText('1 / 2')
  await advance.click()
  await expect(panel).toContainText(en.visitAdjusted)
  await panel.getByRole('button',{name:en.visitMute}).click()
  await expect(page.locator('.dock')).toBeVisible()
  expect(calls).toBe(3)
  await page.locator('.avatarJump').click()
  await page.locator('.pageTabs button').last().click()
  await page.getByRole('button',{name:en.again}).click()
  await expect(panel).toContainText('1 / 5')
  await panel.getByRole('button',{name:en.skip}).click()
  await expect(page.locator('.myProfile h1').first()).toBeFocused()
  expect(calls).toBe(3)
  Object.assign(welcome,{mode:'return',settings:{...welcome.settings,welcome:false},restored:2,changes:undefined})
  await page.reload()
  await expect(panel).toContainText('1 / 1')
  await expect(panel).toContainText(en.visitExpired)
  await expect(panel.locator('.audit')).toHaveCount(0)
})
