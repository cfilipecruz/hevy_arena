import { expect, test } from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}
import pt from '../src/locales/pt-PT.json' with {type:'json'}

test('connected settings require an explicit save and support restore and withdrawal on mobile',async({page})=>{
  await page.setViewportSize({width:320,height:800})
  await page.emulateMedia({reducedMotion:'reduce'})
  const now=Math.floor(Date.now()/1000)
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,preferences:true,zone:'Pacific/Auckland',page:0,total:1,reconcile_due:0,expires:now+600,
    connectedAt:now-3600,portrait:[(now-7200)*1000]
  }}))
  let saved: {language:string;guidance:boolean;until:number}|null=null
  let fail=true
  await page.route('**/api/auth/hevy/profile',route=>{
    const body=route.request().postDataJSON()
    if(fail){
      fail=false
      return route.fulfill({status:503})
    }
    if(body.action==='read')return route.fulfill({body:JSON.stringify(saved),contentType:'application/json'})
    if(body.action==='save'&&body.consent===true)saved={language:body.language,guidance:body.guidance,until:now+2592000}
    if(body.action==='forget')saved=null
    return route.fulfill({status:204})
  })
  await page.goto('/#connected')
  await page.locator('.avatarJump').click()
  await page.locator('.pageTabs button').last().click()
  const panel=page.locator('.settings')
  await expect(panel).toContainText(en.calendarPolicy.replace('{{zone}}','Pacific/Auckland'))
  await panel.getByText(en.retry,{exact:true}).click()
  await expect(panel).toContainText(en.emptyPrefs)
  await panel.getByText(en.savePrefs).press('Enter')
  await expect(panel).toContainText(en.savedPrefs)
  await panel.getByLabel(en.language).selectOption('pt-PT')
  await expect(panel).toContainText(pt.preferenceNotice)
  await expect(panel).toContainText(pt.calendarPolicy.replace('{{zone}}','Pacific/Auckland'))
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await panel.getByText(pt.applyPrefs).click()
  await expect(panel).toContainText(en.appliedPrefs)
  await panel.getByText(en.removePrefs).click()
  await expect(panel).toContainText(en.removedPrefs)
  expect(saved).toBeNull()
})
