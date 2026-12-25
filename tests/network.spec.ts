import {test,expect,type Page} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}
const click=(p:Page,name:string)=>p.getByRole('button',{name,exact:true}).click()
const post=(p:Page,action:string,fields:object={})=>p.evaluate(async body=>{
  const r=await fetch('/api/social',{method:'POST',headers:{'X-Arena-Social':'1','Content-Type':'application/json'},body:JSON.stringify(body)})
  return {status:r.status,...await r.json()}
},{action,...fields})
test('independent inbox respects opt-in, invite codes, team consent, corrections and blocking',async({browser})=>{
  const pages=await Promise.all([320,390,1100].map(width=>browser.newPage({viewport:{width,height:900}})))
  const [host,a,b]=pages as [Page,Page,Page]
  const suffix=Math.random().toString(36).slice(2,10)
  const names=['host','one','two'].map(n=>n+suffix)
  try{
    for(const [index,p] of pages.entries()){
      await p.goto('/?circle')
      await click(p,'Shared inbox')
      await p.getByLabel('Username',{exact:true}).fill(names[index]!)
      await click(p,'Create local account')
      await expect(p.getByText('@'+names[index],{exact:true})).toBeVisible()
    }
    const hostID=(await post(host,'state')).me.id
    expect((await post(a,'find',{name:names[0]})).found).toBeNull()
    await click(host,en.settings)
    await host.getByLabel('Allow exact username search').click()
    await expect(host.getByLabel('Allow exact username search')).toBeChecked()
    await a.getByLabel('Username',{exact:true}).fill('@'+names[0]!.toUpperCase())
    await click(a,'Search')
    await click(a,'Send request @'+names[0])
    await expect(a.getByText(/· Sent/)).toBeVisible()
    await click(host,'Refresh inbox ↻')
    await host.locator('.network .pills button').first().click()
    await click(host,en.acceptAsk)
    await expect(host.locator('.network .mini')).toHaveCount(2)
    await host.getByText('Use invitation code').click()
    await click(host,'Create invitation')
    const code=await host.getByLabel(en.copyCode).inputValue()
    const url=await host.getByLabel(en.copyURL).inputValue()
    await b.goto(url)
    await expect(b.getByLabel(en.pasteFriend)).toHaveValue(code)
    await click(b,'Send request')
    await expect(b.getByText(/· Sent/)).toBeVisible()
    expect((await post(b,'request',{code})).status).toBe(409)
    await click(host,'Refresh inbox ↻')
    await click(host,en.acceptAsk)
    await click(host,'Challenge @'+names[1])
    await expect(host.locator('.compose input:checked')).toHaveCount(1)
    await expect(host.getByLabel('@'+names[1])).toBeChecked()
    for(const box of await host.locator('.network input[type=checkbox]').all())await box.check()
    await host.getByLabel('Duration in days').selectOption('3')
    await host.getByLabel('Objective').selectOption('gratitude')
    await click(host,'Invite team · 2')
    await click(host,'Send my thanks')
    const quest=(await post(a,'state')).quests[0]
    expect(quest.deadline-quest.started).toBe(3*86400)
    expect((await post(a,'done',{id:quest.id})).status).toBe(409)
    for(const p of [a,b]){
      expect((await post(p,'join',{id:quest.id})).status).toBe(200)
      expect((await post(p,'done',{id:quest.id})).status).toBe(200)
      expect((await post(p,'done',{id:quest.id})).status).toBe(409)
    }
    await click(host,'Refresh inbox ↻')
    await host.getByRole('button',{name:en.roundHistory}).click()
    await expect(host.getByText('Team pin earned')).toBeVisible()
    await click(host,en.rematch)
    await expect(host.locator('.network .chain')).toHaveCount(2)
    await host.locator('header select').selectOption('pt-PT')
    await host.screenshot({path:'test-results/network-320.png',fullPage:true})
    expect(await host.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    const replay=(await post(a,'state')).quests[0]
    expect((await post(a,'decline',{id:replay.id})).status).toBe(200)
    expect((await post(b,'join',{id:replay.id})).status).toBe(409)
    expect((await post(a,'block',{id:hostID})).status).toBe(200)
    expect((await post(host,'state')).quests).toEqual([])
    expect((await post(a,'find',{name:names[0]})).found).toBeNull()
    expect((await post(a,'request',{id:hostID})).status).toBe(409)
  }finally{
    await Promise.all(pages.map(async p=>{await post(p,'erase').catch(()=>{});await p.close()}))
  }
})
