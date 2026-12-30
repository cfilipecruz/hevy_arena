import { expect, test } from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}
import pt from '../src/locales/pt-PT.json' with {type:'json'}


test('owner withdrawal clears other tabs and rechecks before applying',async({page,context})=>{
  const sibling=await context.newPage()
  let saved=true
  const continuity='a'.repeat(64)
  const now=Math.floor(Date.now()/1000)
  await context.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,continuity,preferences:true,zone:'UTC',page:0,total:0,reconcile_due:0,expires:now+3600,portrait:[]
  }}))
  await context.route('**/api/auth/hevy/profile',route=>{
    expect(route.request().headers()['x-arena-continuity']).toBe(continuity)
    if(route.request().postDataJSON().action==='forget'){
      saved=false
      return route.fulfill({status:204})
    }
    return route.fulfill({contentType:'application/json',body:JSON.stringify(saved?{language:'en',guidance:true,until:now+600}:null)})
  })
  await page.goto('/#connected')
  await page.locator('.avatarJump').click()
  await page.locator('.pageTabs button').last().click()
  const panel=page.locator('.settings')
  await expect(panel.getByText(en.applyPrefs)).toBeVisible()
  await sibling.goto('/#connected')
  await sibling.locator('.avatarJump').click()
  await sibling.locator('.pageTabs button').last().click()
  await sibling.locator('.settings').getByText(en.removePrefs).click()
  await expect(sibling.locator('.settings')).toContainText(en.removedPrefs)
  await expect(panel).toContainText(en.emptyPrefs)
  await expect(panel.getByText(en.applyPrefs)).toHaveCount(0)
  saved=true
  await page.reload()
  await page.locator('.avatarJump').click()
  await page.locator('.pageTabs button').last().click()
  await expect(panel.getByText(en.applyPrefs)).toBeVisible()
  saved=false
  await panel.getByText(en.applyPrefs).click()
  await expect(panel).toContainText(en.emptyPrefs)
  await expect(panel).not.toContainText(en.appliedPrefs)
})

test('expired settings cannot be restored from an open tab',async({page})=>{
  await page.clock.install()
  const now=Math.floor(Date.now()/1000)
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,preferences:true,zone:'UTC',page:0,total:0,reconcile_due:0,expires:now+3600,portrait:[]
  }}))
  await page.route('**/api/auth/hevy/profile',route=>route.fulfill({json:{language:'en',guidance:true,until:now+60}}))
  await page.goto('/#connected')
  await page.locator('.avatarJump').click()
  await page.locator('.pageTabs button').last().click()
  const panel=page.locator('.settings')
  await expect(panel.getByText(en.applyPrefs)).toBeVisible()
  await page.clock.fastForward(61000)
  await expect(panel).toContainText(en.emptyPrefs)
  await expect(panel.getByText(en.applyPrefs)).toHaveCount(0)
})

test('a corrected history clears equipment without silently re-equipping it on recovery',async({page})=>{
  await page.clock.install()
  const now=Math.floor(Date.now()/1000)
  const earned=Array.from({length:12},(_,i)=>(now-(i+1)*604800)*1000)
  let portrait=earned
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,preferences:true,zone:'UTC',page:0,total:portrait.length,reconcile_due:0,expires:now+3600,portrait
  }}))
  await page.goto('/#connected')
  await page.getByText(en.skip,{exact:true}).click()
  await page.locator('.avatarJump').click()
  const editor=page.locator('.wardrobe')
  await editor.locator('summary').click()
  const title=editor.getByLabel(en.titleChoice)
  const avatar=editor.getByLabel(en.avatarChoice)
  await title.selectOption({index:2})
  await avatar.selectOption({index:1})
  await editor.locator('.customize select').nth(1).selectOption({index:1})
  await expect(page.locator('.podium details')).toHaveCount(1)
  portrait=[]
  await page.clock.fastForward(61000)
  await expect(title).toHaveValue('')
  await expect(avatar).toHaveValue('')
  await expect(page.locator('.podium details')).toHaveCount(0)
  portrait=earned
  await page.clock.fastForward(61000)
  await expect(avatar.locator('option').nth(1)).toBeAttached()
  await expect(title).toHaveValue('')
  await expect(avatar).toHaveValue('')
  await expect(page.locator('.podium details')).toHaveCount(0)
})

test('private showcase saves system IDs only and restores the chosen rank on mobile',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  const now=Math.floor(Date.now()/1000)
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,preferences:true,zone:'UTC',page:0,total:0,reconcile_due:0,expires:now+3600,portrait:[]
  }}))
  await page.clock.install()
  let deadline=now+1000
  const actions:string[]=[]
  await page.route('**/api/auth/hevy/profile',route=>{
    const body=route.request().postDataJSON()
    actions.push(body.action)
    if(body.action==='clearDisplay')return route.fulfill({status:204})
    if(body.action==='saveDisplay')expect(body).toEqual({action:'saveDisplay',consent:true,equipped:['rookie','','','','']})
    return route.fulfill({json:{equipped:['rookie','','','',''],corrected:false,until:deadline}})
  })
  await page.goto('/#connected')
  await page.locator('.avatarJump').click()
  const editor=page.locator('.wardrobe')
  await editor.locator('summary').click()
  await editor.getByLabel(en.playerAlias).fill('private nickname')
  const title=editor.getByLabel(en.titleChoice)
  await title.selectOption('rookie')
  await editor.getByText(en.visitEquip).click()
  await expect(editor).toContainText(en.savedPrefs)
  const expiration=(locale:string)=>new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(deadline*1000)
  await expect(editor).toContainText(en.preferenceExpiry.replace('{{date}}',expiration('en')))
  await page.locator('header select').selectOption('pt-PT')
  await expect(editor).toContainText(pt.preferenceExpiry.replace('{{date}}',expiration('pt-PT')))
  await page.locator('header select').selectOption('en')
  await title.selectOption('')
  await editor.getByText(en.visitRestore).click()
  await expect(title).toHaveValue('rookie')
  await page.clock.fastForward(1001000)
  await expect(editor).toContainText(en.visitNoItems)
  await expect(editor).not.toContainText(en.visitApplied)
  deadline=now-60
  await editor.getByText(en.visitRestore).click()
  await expect(editor.getByRole('alert')).toContainText(en.visitFailed)
  await expect(editor.getByText(en.visitRestore)).toHaveCount(1)
  await editor.getByText(en.visitClear).click()
  await expect(editor).toContainText(en.removedPrefs)
  expect(actions).toEqual(['saveDisplay','loadDisplay','loadDisplay','clearDisplay'])
})

test('a stale preference read cannot confirm a write or duplicate it on retry',async({page})=>{
  const now=Math.floor(Date.now()/1000)
  await page.route('**/api/auth/hevy/session',route=>route.fulfill({json:{
    connected:true,preferences:true,page:0,total:0,reconcile_due:0,expires:now+3600,portrait:[]
  }}))
  let writes=0
  let release!:()=>void
  const pause=new Promise<void>(resolve=>{release=resolve})
  await page.route('**/api/auth/hevy/profile',async route=>{
    if(route.request().postDataJSON().action==='save'){
      writes++
      await pause
      return route.fulfill({status:204})
    }
    return route.fulfill({body:'null',contentType:'application/json'})
  })
  await page.goto('/#connected')
  await page.locator('.avatarJump').click()
  await page.locator('.pageTabs button').last().click()
  const panel=page.locator('.settings')
  await panel.getByText(en.savePrefs).click()
  await expect(panel.getByText(en.visitSaving)).toBeVisible()
  await expect(panel.getByText(en.savePrefs)).toBeDisabled()
  release()
  await expect(panel.getByRole('alert')).toBeVisible()
  await expect(panel).not.toContainText(en.savedPrefs)
  await panel.getByText(en.retry,{exact:true}).click()
  await expect(panel).toContainText(en.emptyPrefs)
  expect(writes).toBe(1)
})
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
