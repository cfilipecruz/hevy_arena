import {test,expect} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}
import pt from '../src/locales/pt-PT.json' with {type:'json'}
import {readFile} from 'node:fs/promises'
import {encode} from 'uqr'

test('mobile owner opts in, creates a local QR only for the guest reference and withdraws access',async({page})=>{
  await page.setViewportSize({width:320,height:760})
  const now=Math.floor(Date.now()/1000)
  const owner='b'.repeat(64),guest='d'.repeat(64)
  let published=false
  await page.route('**/api/auth/hevy/session',r=>r.fulfill({json:{
    connected:true,total:1,page:0,reconcile_due:0,expires:now+3600,portrait:[(now-7200)*1000],vault:true
  }}))
  await page.route('**/api/auth/hevy/vault',r=>{
    const body=r.request().postDataJSON()
    expect(body.code===owner).toBe(true)
    if(body.action==='withdraw')return r.fulfill({json:{status:'unpublished'}})
    if(body.action==='publish'){
      expect(body.consent).toBe(true)
      published=true
    }
    return r.fulfill({json:{
      status:'valid',issued:now,expires:now+3600,zone:'UTC',
      publication:published?{published:true,alias:'Arena-fixture',code:guest}:{published:false},
      award:{id:'fixture',title:'Test',tier:0,version:1,date:19000,days:1,
        rule:'Synthetic',value:1,goal:1,historical:true}
    }})
  })
  await page.goto('/#connected')
  await page.locator('.avatarJump').click()
  const panel=page.locator('.vault')
  await panel.locator('summary').first().click()
  await panel.getByRole('button',{name:'Verify code'}).click()
  await panel.locator('textarea').fill(owner)
  await panel.locator('form button').last().click()
  await expect(panel).toContainText(en.inspectionConsent)
  await expect(panel.getByText(en.showQR)).toHaveCount(0)
  await panel.getByRole('button',{name:en.inspectionPublish}).click()
  const qr=panel.getByRole('img',{name:en.guestQRLabel})
  await expect(qr).toHaveCount(0)
  await panel.getByRole('button',{name:en.showQR}).press('Enter')
  await expect(qr).toBeVisible()
  const {size,data}=encode(new URL(page.url()).origin+'/?verify#receipt='+guest,{ecc:'M',border:4})
  expect(await qr.getAttribute('viewBox')).toBe('0 0 '+size+' '+size)
  const modules=await qr.locator('path').getAttribute('d')
  const expected=data.map((row,y)=>row.map((ink,x)=>ink?'M'+x+' '+y+'h1v1h-1Z':'').join('')).join('')
  expect(modules===expected).toBe(true)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await panel.getByRole('button',{name:en.inspectionWithdraw}).click()
  await expect(panel).toContainText(en.lookup_unpublished)
  await expect(qr).toHaveCount(0)
  await expect(panel.locator('.publicCode')).toHaveCount(0)
})

test('download verifies again, localizes the private file and never issues a second credential',async({page})=>{
  const now=Math.floor(Date.now()/1000)
  const synthetic='a'.repeat(64)
  const actions:string[]=[]
  await page.route('**/api/auth/hevy/session',r=>r.fulfill({json:{
    connected:true,total:1,page:0,reconcile_due:0,expires:now+3600,portrait:[(now-7200)*1000],vault:true
  }}))
  await page.route('**/api/auth/hevy/vault',r=>{
    const body=r.request().postDataJSON()
    actions.push(body.action)
    if(body.action==='forgetCopy'){
      expect(body.code===synthetic).toBe(true)
      return r.fulfill({json:{status:'copyRemoved'}})
    }
    if(actions.length===6)return r.fulfill({json:{status:'revoked'}})
    if(body.action==='retain')expect(body.consent).toBe(true)
    return r.fulfill({json:{
      status:'valid',issued:now,expires:now+3600,zone:'Europe/Lisbon',
      consentAvailable:true,until:actions.length===2?now+2592000:undefined,
      award:{id:'fixture',title:'Teste',tier:0,version:2,date:19000,days:1,
        rule:'Synthetic',value:1,goal:1,historical:true}
    }})
  })
  await page.goto('/#connected')
  await page.locator('header select').selectOption('pt-PT')
  await page.locator('.avatarJump').click()
  const panel=page.locator('.vault')
  await panel.locator('summary').first().click()
  await panel.getByRole('button',{name:'Verificar código'}).click()
  await panel.locator('textarea').fill(synthetic)
  await panel.locator('form button').last().click()
  const save=panel.getByRole('button',{name:pt.downloadReceipt})
  const keep=panel.getByRole('button',{name:pt.retainReceipt})
  await expect(panel).toContainText(pt.retentionScope)
  expect(actions).toEqual(['verify'])
  await keep.click()
  await expect(panel).toContainText(pt.retainedReceipt.split('{{')[0]!)
  await expect(keep).toHaveCount(0)
  await panel.getByText(pt.visitForgetReceipt).click()
  await expect(panel).toContainText(pt.visitForgotReceipt)
  await expect(save).toHaveCount(0)
  await panel.locator('form button').last().click()
  await expect(keep).toBeVisible()
  const [file]=await Promise.all([page.waitForEvent('download'),save.click()])
  expect(file.suggestedFilename()).toBe('arena-certificado.txt')
  const content=await readFile(await file.path(),'utf8')
  for(const field of [pt.privateReceipt,pt.bronze,'Teste','v2',synthetic,'Europe/Lisbon',pt.receiptScope]){
    expect(content.includes(field)).toBe(true)
  }
  expect(content.includes('Synthetic')).toBe(false)
  await save.click()
  await expect(panel.getByRole('status')).toContainText('Revogado')
  await expect(save).toHaveCount(0)
  expect(actions).toEqual(['verify','retain','forgetCopy','verify','verify','verify'])
})

test('one evolving card turns continuously in place with independent stages',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/?demo')
  await page.getByText(en.skip).click()
  await page.locator('nav button').nth(1).click()
  await page.locator('.albumMenu > details > summary').click()
  await page.getByRole('combobox',{name:en.filter,exact:true}).selectOption('all')
  await page.locator('.albumMenu > details > summary').click()
  const card=page.locator('.scene').filter({has:page.locator('.showBack b',{hasText:en.stampBook})})
  await expect(card).toHaveCount(1)
  await card.evaluate(el=>el.scrollIntoView({block:'center'}))
  const grid=()=>page.locator('.scene').evaluateAll(nodes=>nodes.filter((el):el is HTMLElement=>el instanceof HTMLElement).map(el=>[el.offsetTop,el.offsetWidth,el.offsetHeight]))
  const before=await grid()
  const stages=card.locator('.obverse .stepsIn button')
  await expect(stages).toHaveText(['I','II','III','IV'])
  await expect(stages.first()).toHaveAttribute('aria-current','step')
  await expect(card.locator('.showBack .pin')).toHaveCSS('opacity','1')
  await stages.last().click()
  await expect(card.locator('.showBack .pin')).toHaveCSS('opacity','0.46')
  await expect(card.locator('.cardDate')).toHaveText(en.cardLocked)
  await expect(card.locator('.showBack small')).toContainText(en.locked)
  await expect(stages.first()).toHaveAttribute('aria-current','step')
  await expect(stages.last()).toHaveAttribute('aria-pressed','true')
  await expect(card.locator('.rotor')).not.toHaveClass(/flipped/)
  await expect(card.getByRole('group',{name:en.stages})).toHaveCount(1)
  await card.locator('.showBack').evaluate(node=>{
    if(!(node instanceof HTMLButtonElement))throw Error('Missing button')
    node.click()
    node.closest('.rotor')!.getAnimations()[0]?.pause()
  })
  const rotor=card.locator('.rotor')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  for(const angle of [40,89,138,180]){
    const measured=await rotor.evaluate((el,target)=>{
      const turn=el.getAnimations()[0]!
      turn.pause()
      let lo=0,hi=Number(turn.effect!.getTiming().duration),deg=0
      for(let i=0;i<16;i++){
        const mid=(lo+hi)/2
        turn.currentTime=mid
        const matrix=new DOMMatrix(getComputedStyle(el).transform)
        deg=Math.acos(Math.min(1,Math.max(-1,matrix.m11)))*180/Math.PI
        if(deg<target)lo=mid
        else hi=mid
      }
      return deg
    },angle)
    expect(Math.abs(measured-angle)).toBeLessThan(1)
    await page.screenshot({path:'test-results/flip-'+angle+'.png'})
    expect(await grid()).toEqual(before)
  }
  await rotor.evaluate(el=>el.getAnimations()[0]?.finish())
  await expect(card.locator('.verso')).toContainText(en.stampBookInfo.replace('{{count}}','500'))
  await expect(card.locator('.verso')).toContainText('/ 500')
  await expect(card.locator('.verso .wear')).toHaveCount(0)
  await card.locator('.verso .stepsIn button').first().click()
  await expect(card.locator('.verso')).toContainText(en.earnedDate)
  await card.locator('.showFront').press('Enter')
  const frames=await rotor.evaluate(async el=>{
    const values=[]
    for(let i=0;i<20;i++){
      await new Promise(requestAnimationFrame)
      values.push(new DOMMatrix(getComputedStyle(el).transform).m11)
    }
    return values
  })
  expect(new Set(frames.filter(x=>Math.abs(x)<.999)).size).toBeGreaterThan(2)
  await expect(card.locator('.showBack')).toBeFocused()
  await expect(rotor).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 0)')
  expect(await grid()).toEqual(before)
})
test('live history separates import from new awards and only offers enabled private verification',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const portrait=Array.from({length:6},(_,i)=>new Date(2024,0,1+i,10).getTime())
  let vault=false
  await page.route('**/api/auth/hevy/session',r=>r.fulfill({json:{
    connected:true,total:portrait.length,portrait,vault,connectedAt:portrait[1]!/1000,
    expires:Math.floor(Date.now()/1000)+3600,page:0,reconcile_due:0
  }}))
  await page.goto('/#connected')
  await page.getByText(en.skip).click()
  await page.locator('nav button').nth(1).click()
  const days=page.locator('.scene').filter({has:page.getByRole('button',{name:en.bolt,exact:true})})
  await days.locator('.obverse .stepsIn button').first().click()
  await page.getByRole('button',{name:en.star,exact:true}).click()
  await page.locator('.flipped .receipt').click()
  await expect(page.getByRole('dialog').getByRole('button',{name:en.close})).toBeFocused()
  await page.getByRole('dialog').locator('summary').click()
  await expect(page.getByRole('dialog')).toContainText(en.imported)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.locator('.scene').filter({has:page.getByRole('button',{name:en.star,exact:true})}).locator('.obverse .stepsIn button').nth(1).click()
  await page.getByRole('button',{name:en.bolt,exact:true}).click()
  await page.locator('.flipped .receipt').click()
  await expect(page.getByRole('dialog')).toContainText(en.fresh)
  await page.keyboard.press('Escape')
  await page.locator('.avatarJump').click()
  await expect(page.locator('.vault')).toHaveCount(0)
  vault=true
  await page.reload()
  await page.locator('.avatarJump').click()
  await page.locator('.vault summary').click()
  await expect(page.getByText('Verify code')).toBeVisible()
  await expect(page.locator('.samples')).toHaveCount(0)
})

for(const language of ['en','pt-PT']){
  test('medal backs fit and a tap rotates in real time '+language,async({page})=>{
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.goto('/?demo')
    await page.getByText(en.skip).click()
    await page.locator('header select').selectOption(language)
    await page.locator('nav button').nth(1).click()
    const front=page.locator('.album .showBack').first()
    await front.click()
    const frames=await page.locator('.rotor').first().evaluate(async el=>{
      const widths=[]
      for(let i=0;i<24;i++){
        await new Promise(requestAnimationFrame)
        widths.push(Math.round(el.getBoundingClientRect().width))
      }
      return widths
    })
    expect(new Set(frames).size).toBeGreaterThan(3)
    for(const width of [320,390,768,1024,1280,1440,1920,2560]){
      await page.setViewportSize({width,height:900})
      const clipped=await page.locator('.cardBody,.showFront').evaluateAll(nodes=>
        nodes.filter(el=>el.scrollHeight>el.clientHeight+1).map(el=>el.querySelector('b')?.textContent))
      expect(clipped,String(width)).toEqual([])
    }
  })
}

test('enabled overrides system reduction and system default follows changes',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/?demo&medals')
  await expect(page.locator('.rotor').first()).toHaveCSS('transition-duration','0s')
  await page.evaluate(()=>localStorage.setItem('arena.motion','enabled'))
  await page.reload()
  await expect(page.locator('.rotor').first()).toHaveCSS('transition-duration','0.8s')
  await page.evaluate(()=>localStorage.setItem('arena.motion','system'))
  await page.reload()
  await expect(page.locator('.rotor').first()).toHaveCSS('transition-duration','0s')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect(page.locator('.rotor').first()).toHaveCSS('transition-duration','0.8s')
})

test('system and device preferences independently disable the rotation',async({page})=>{
  for(const [system,profile] of [[true,false],[false,true],[true,true]] as const){
    await page.emulateMedia({reducedMotion:system?'reduce':'no-preference'})
    await page.goto('/?demo&medals')
    if(profile)await page.evaluate(()=>document.documentElement.classList.add('noMotion'))
    await expect(page.locator('.motionCheck')).toHaveCount(0)
    const card=page.locator('.album .scene').first()
    await card.locator('.showBack').click()
    await expect(card.locator('.rotor')).toHaveCSS('transition-duration','0s')
    await expect(card.locator('.showFront')).toBeFocused()
    await card.locator('.showFront').click()
    await expect(card.locator('.showBack')).toBeFocused()
  }
})

test('mystery art occupies its own row above the rarity at phone and desktop widths',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/?demo&medals')
  const mystery=page.locator('.album .scene').filter({has:page.locator('.showBack b',{hasText:en.hide})}).first()
  await mystery.locator('.showBack').click()
  const back=mystery.locator('.showFront')
  await expect(back.locator('svg')).toHaveCount(1)
  for(const width of [390,1440]){
    await page.setViewportSize({width,height:900})
    const art=await back.locator('svg').boundingBox()
    const label=await back.locator('small').boundingBox()
    expect(art!.y+art!.height).toBeLessThanOrEqual(label!.y)
  }
})

test('profile spots require a confirmed swap and survive reload, movement and removal',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/?demo&medals')
  const cards=page.locator('.album .scene:has(time)')
  const profile=page.locator('.avatarJump')
  const podium=page.locator('.podium')
  const shelf=async(expected:string[])=>{
    await profile.click()
    await expect(podium.locator('b')).toHaveText(expected)
    await page.locator('nav button').nth(1).click()
  }
  async function feature(i:number){
    const card=cards.nth(i)
    await card.locator('.showBack').press('Enter')
    await card.locator('.wear').press('Space')
    await expect(card.locator('.showFront')).toBeVisible()
  }
  await expect(cards.nth(5)).toBeVisible()
  const expected=await cards.locator('.showBack b').allTextContents()
  for(let i=0;i<3;i++){
    await feature(i)
    await expect(cards.nth(i).locator('.wear')).toHaveAttribute('aria-pressed','true')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.keyboard.press('Escape')
  }
  await feature(3)
  const modal=page.locator('.swapMedal')
  await expect(modal.locator('.featureChoice')).toHaveCount(4)
  await expect(modal.locator('button').last()).toBeDisabled()
  await modal.getByRole('radio').nth(1).check()
  await page.keyboard.press('Escape')
  await expect(cards.nth(3).locator('.wear')).toBeFocused()
  await cards.nth(3).locator('.wear').press('Enter')
  await modal.getByRole('radio').last().check()
  await modal.locator('button').first().click()
  await expect(modal).toHaveCount(0)
  const active=expected.slice(0,3)
  await shelf(active)
  for(let i=0;i<3;i++){
    await feature(i+3)
    await modal.getByRole('radio').nth(i).check()
    await modal.locator('button').last().press('Enter')
    active[i]=expected[i+3]!
    await shelf(active)
  }
  await profile.click()
  await podium.locator('summary').first().click()
  await podium.locator('.slotTools button').first().click()
  await expect(podium.locator('b')).toHaveText([active[1]!,active[0]!,active[2]!])
  await podium.locator('details[open] .slotTools button').last().click()
  await expect(podium.locator('.freeSpot')).toHaveCount(1)
  await page.reload()
  await profile.click()
  await expect(podium.locator('b')).toHaveText([active[1]!,active[2]!])
  await expect(podium.locator('.freeSpot')).toHaveCount(1)
})

test('touch actions stay clear of text and stage controls on both compact and wide cards',async({browser})=>{
  for(const [width,height] of [[320,700],[375,812],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]] as const){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
    try{
      await page.goto('/?demo&medals')
      const card=page.locator('.album .scene:has(time)').first()
      const front=card.locator('.showBack')
      await front.tap()
      const actions=card.locator('.cardActions')
      const details=actions.locator('.receipt')
      const feature=actions.locator('.wear')
      const controls=card.locator('.verso .stepsIn')
      const text=await card.locator('.showFront').boundingBox()
      const steps=await controls.boundingBox()
      for(const button of [details,feature]){
        const bounds=await button.boundingBox()
        expect(bounds!.width).toBeGreaterThanOrEqual(44)
        expect(bounds!.height).toBeGreaterThanOrEqual(44)
        expect(bounds!.y).toBeGreaterThanOrEqual(text!.y+text!.height-1)
        expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(steps!.y+1)
      }
      await details.tap()
      const sheet=page.locator('.medalSheet')
      await expect(sheet.locator('.stageTrail li')).toHaveCount(4)
      await expect(sheet.getByRole('progressbar')).toHaveJSProperty('position',1)
      await expect(sheet.locator('details')).not.toHaveAttribute('open','')
      await sheet.getByRole('button',{name:en.close}).tap()
      await expect(details).toBeFocused()
      await feature.tap()
      await expect(feature).toHaveAttribute('aria-pressed','true')
      await expect(card.locator('.rotor')).toHaveClass(/flipped/)
      await card.locator('.showFront').tap()
      await expect(front).toBeVisible()
    }finally{await page.close()}
  }
})

test('one showcase slot tracks an explicit earned stage even when all stages share the same ID',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/?demo&medals')
  await page.getByText(en.tryHistory).first().click()
  const medal=page.locator('.scene:has(time)').filter({has:page.locator('.showBack b',{hasText:en.mammoth})}).first()
  await medal.locator('.showBack').click()
  await medal.locator('.verso .stepsIn button').first().click()
  await medal.locator('.wear').click()
  await expect(medal.locator('.wear')).toHaveAttribute('aria-pressed','true')
  await medal.locator('.verso .stepsIn button').nth(1).click()
  await expect(medal.locator('.wear')).toHaveAttribute('aria-pressed','false')
  await medal.locator('.wear').click()
  const modal=page.locator('.swapMedal')
  await expect(modal.getByRole('button',{name:en.close,exact:true})).toBeVisible()
  await expect(modal.locator('button').last()).toBeDisabled()
  await expect(modal.getByRole('radio')).toHaveCount(1)
  await modal.getByRole('radio').check()
  await modal.locator('button').last().click()
  await expect(medal.locator('.wear')).toHaveAttribute('aria-pressed','true')
  await page.locator('.avatarJump').click()
  await expect(page.locator('.podium details')).toHaveCount(1)
  await expect(page.locator('.podium details')).toHaveClass('tone1')
})
