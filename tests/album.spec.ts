import {test,expect} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}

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
  await page.locator('nav button').last().click()
  await expect(page.locator('.vault')).toHaveCount(0)
  vault=true
  await page.reload()
  await page.locator('nav button').last().click()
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

test('system and device preferences independently disable the rotation',async({page})=>{
  for(const [system,profile] of [[true,false],[false,true],[true,true]] as const){
    await page.emulateMedia({reducedMotion:system?'reduce':'no-preference'})
    await page.goto('/?demo&medals')
    if(profile)await page.evaluate(()=>document.documentElement.classList.add('noMotion'))
    await page.locator('.motionCheck summary').click()
    await expect(page.locator('.systemMotion')).toBeVisible({visible:system})
    await expect(page.locator('.profileMotion')).toBeVisible({visible:profile})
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
