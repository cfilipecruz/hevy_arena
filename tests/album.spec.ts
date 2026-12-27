import {test,expect} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}

test('one evolving card turns continuously in place with independent stages',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/?demo')
  await page.getByText(en.skip).click()
  await page.locator('nav button').nth(1).click()
  await page.locator('.albumMenu > details > summary').click()
  await page.getByRole('combobox',{name:en.filter,exact:true}).selectOption('evolving')
  await page.locator('.albumMenu > details > summary').click()
  const card=page.locator('.scene').filter({has:page.locator('.showBack b',{hasText:en.stampBook})})
  await expect(card).toHaveCount(1)
  await card.evaluate(el=>el.scrollIntoView({block:'center'}))
  const grid=()=>page.locator('.scene').evaluateAll(nodes=>nodes.filter((el):el is HTMLElement=>el instanceof HTMLElement).map(el=>[el.offsetTop,el.offsetWidth,el.offsetHeight]))
  const before=await grid()
  const stages=card.locator('.obverse .stepsIn button')
  await expect(stages.first()).toHaveAttribute('aria-current','step')
  await stages.last().click()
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
  await expect(card.locator('.verso')).toContainText('500')
  await expect(card.locator('.verso .wear')).toHaveCount(0)
  await card.locator('.verso .stepsIn button').first().click()
  await expect(card.locator('.verso')).toContainText(en.earnedDate)
  await card.locator('.showFront').press('Enter')
  await expect(card.locator('.showBack')).toBeFocused()
  await expect(rotor).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 0)')
  expect(await grid()).toEqual(before)
})
test('live history separates import from new awards and only offers enabled private verification',async({page})=>{
  const portrait=Array.from({length:6},(_,i)=>new Date(2024,0,1+i,10).getTime())
  let vault=false
  await page.route('**/api/auth/hevy/session',r=>r.fulfill({json:{
    connected:true,total:portrait.length,portrait,vault,connectedAt:portrait[1]!/1000,
    expires:Math.floor(Date.now()/1000)+3600,page:0,reconcile_due:0
  }}))
  await page.goto('/#connected')
  await page.getByText(en.skip).click()
  await page.locator('nav button').nth(1).click()
  await page.getByRole('button',{name:en.star,exact:true}).click()
  await page.locator('.flipped .receipt').click()
  if(!await page.locator('.certificate details[open]').count())await page.locator('.certificate summary').click()
  await expect(page.locator('.certificate')).toContainText(en.imported)
  await page.getByText(en.close,{exact:true}).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:en.bolt,exact:true}).click()
  await page.locator('.flipped .receipt').click()
  await page.locator('.certificate summary').click()
  await expect(page.locator('.certificate')).toContainText(en.fresh)
  await page.getByText(en.close,{exact:true}).click()
  await page.locator('nav button').last().click()
  await expect(page.locator('.vault')).toHaveCount(0)
  vault=true
  await page.reload()
  await page.locator('nav button').last().click()
  await page.getByRole('button',{name:en.verifyPage}).click()
  await expect(page.getByText('Verify code')).toBeVisible()
  await expect(page.locator('.samples')).toHaveCount(0)
})
test('uninterrupted rotation passes its edge on the same element and respects both motion settings',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/?demo')
  await page.getByText(en.skip).click()
  await page.locator('nav button').nth(1).click()
  const card=page.locator('.scene').first()
  const frames=await card.evaluate(async scene=>{
    const rotor=scene.querySelector('.rotor')!
    const sample=()=>{
      if(scene.querySelector('.rotor')!==rotor)throw Error('replaced rotor')
      return new DOMMatrix(getComputedStyle(rotor).transform).m11
    }
    const cos=[sample()]
    scene.querySelector<HTMLButtonElement>('.showBack')!.click()
    const start=performance.now()
    do{
      await new Promise(requestAnimationFrame)
      cos.push(sample())
    }while(performance.now()-start<1200&&cos.at(-1)!>-.999)
    return cos
  })
  expect(frames[0]).toBe(1)
  expect(frames.some(c=>Math.abs(c)<.28)).toBe(true)
  expect(frames.at(-1)).toBeLessThan(-.99)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(card.locator('.rotor')).toHaveCSS('transition-duration','0s')
  await page.evaluate(()=>document.documentElement.classList.add('noMotion'))
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect(card.locator('.rotor')).toHaveCSS('transition-duration','0s')
})
test('certificate opens only an owner-issued code and links to private verification',async({page})=>{
  const portrait=Array.from({length:5},(_,i)=>Date.UTC(2025,0,i+1,15))
  await page.route('**/api/auth/hevy/session',r=>r.fulfill({json:{
    connected:true,total:5,portrait,vault:true,expires:Math.floor(Date.now()/1000)+3600,page:0,reconcile_due:0
  }}))
  const code='c'.repeat(64),actions:string[]=[]
  await page.route('**/api/auth/hevy/vault',r=>{
    const body=r.request().postDataJSON()
    actions.push(body.action)
    if(body.action==='verify')expect(body.code).toBe(code)
    else expect(body.id).toBe('debut')
    return r.fulfill({json:actions.length===1?{status:'unissued'}:{status:'valid',code,issued:1750000000,zone:'UTC',
      award:{id:'debut',motif:'star',tier:0,version:1,days:1,date:20089,value:1,goal:1,historical:true}}})
  })
  await page.goto('/#connected')
  await page.getByText(en.skip).click()
  await page.locator('.dock button').nth(1).click()
  await page.getByRole('button',{name:en.star,exact:true}).click()
  for(let i=0;i<2;i++){
    await page.locator('.flipped .receipt').click()
    if(!i)await page.getByText(en.issuePrivate).click()
    await expect(page.locator('.receiptCode code')).toHaveText(code)
    await page.getByText(en.privateQR,{exact:true}).click()
    await expect(page.getByRole('img',{name:en.privateQR})).toBeVisible()
    await page.getByText(en.close,{exact:true}).click()
  }
  await page.locator('.dock button').last().click()
  await page.getByText(en.verifyPage).click()
  await page.getByText('Verify code',{exact:true}).click()
  await page.locator('.vault textarea').fill(code)
  await page.getByText('Check validity').click()
  await expect(page.getByText('Valid · issued to you')).toBeVisible()
  expect(actions).toEqual(['open','issue','open','verify'])
  expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,location.href]))).not.toContain(code)
})
