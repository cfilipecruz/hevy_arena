import {test,expect} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}
import pt from '../src/locales/pt-PT.json' with {type:'json'}

for(const language of ['en','pt-PT']){
  test('medal artwork, headings, rarity and dates align across every stage in '+language,async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto('/?demo')
    await page.getByText(en.skip).click()
    await page.locator('header select').selectOption(language)
    await page.locator('.dock button').nth(1).click()
    const stages=page.locator('.obverse .stepsIn')
    expect(await stages.count()).toBeGreaterThan(0)
    expect(await page.locator('.obverse:not(:has(.stepsIn))').count()).toBeGreaterThan(0)
    for(const width of [320,375,390,430,768,820,1024,1280,1440]){
      await page.setViewportSize({width,height:900})
      const offsets=async()=>page.locator('.obverse').evaluateAll(faces=>faces.map(face=>{
        const top=face.getBoundingClientRect().top
        return ['.pin','b','small','.cardDate'].map(key=>{
          const el=face.querySelector(key)!
          const rect=el.getBoundingClientRect()
          return [Math.round(rect.top-top),Math.round(rect.height)]
        })
      }))
      const initial=await offsets()
      expect(new Set(initial.map(row=>JSON.stringify(row))).size,'Alignment at '+width).toBe(1)
      for(let stage=0;stage<4;stage++){
        await stages.evaluateAll((groups,i)=>groups.forEach(g=>g.querySelectorAll('button')[i]!.click()),stage)
        expect(await offsets()).toEqual(initial)
        const overflow=await page.locator('.showBack b,.cardDate,.showFront,.cardActions button').evaluateAll(nodes=>nodes.filter(el=>
          el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2).map(el=>el.textContent))
        expect(overflow,'Names and dates at '+width).toEqual([])
      }
    }
  })
}
test('long-history award backs keep original dimensions and fit without nested scrolling',async({page})=>{
  await page.setViewportSize({width:320,height:780})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/?demo')
  await page.getByText(en.tryHistory).click()
  await page.getByText(en.skip).click()
  await page.locator('.dock button').nth(1).click()
  for(const lang of ['en','pt-PT']){
    await page.locator('header select').selectOption(lang)
    for(let i=0;i<4;i++){
      await page.locator('.obverse .stepsIn').evaluateAll((rows,stage)=>rows.forEach(row=>row.querySelectorAll('button')[stage]!.click()),i)
      const failures=await page.locator('.cardCopy').evaluateAll(cards=>cards.filter(card=>{
        const text=card.querySelector('.showFront')!
        return getComputedStyle(card).overflowY==='auto'||text.scrollHeight>text.clientHeight+1||
          card.scrollHeight>card.clientHeight+1||card.closest<HTMLElement>('.scene')!.offsetHeight!==258
      }).map(card=>card.querySelector('b')?.textContent))
      expect(failures).toEqual([])
    }
  }
})

test('device settings restore, customizations stay with the sample, and replay leaves XP alone',async({page})=>{
  await page.goto('/?demo')
  await page.getByText(en.skip).click()
  const profile=page.locator('.dock button').last()
  await profile.click()
  const progress=await page.locator('.showcase .xp').innerText()
  await page.locator('.pageTabs button').last().click()
  await page.getByLabel(en.guidance).check()
  await page.getByLabel(en.noMotion).check()
  await page.getByLabel(en.warm).check()
  await page.locator('.settings select').first().selectOption('pt-PT')
  await page.getByText(pt.playerEdit).click()
  await page.locator('.customize select').first().selectOption('rookie')
  await page.locator('.customize select').nth(1).selectOption('debut')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang','pt-PT')
  await profile.click()
  await expect(page.locator('.showcase h2')).toHaveText(pt.rookie)
  await expect(page.locator('.podium b').first()).toHaveText(pt.star)
  await expect(page.locator('html')).toHaveClass(/noMotion/)
  await expect(page.locator('html')).toHaveClass(/warm/)
  await page.locator('.pageTabs button').last().click()
  await expect(page.getByLabel(pt.guidance)).toBeChecked()
  await page.getByLabel(pt.guidance).uncheck()
  await page.locator('.settings select').first().selectOption('en')
  await page.getByRole('button',{name:en.again}).click()
  await page.getByText(en.skip).click()
  await profile.click()
  await expect(page.locator('.showcase .xp')).toHaveText(progress)
  await page.locator('.pageTabs button').last().click()
  await expect(page.getByLabel(en.guidance)).not.toBeChecked()
})

test('social settings are reached explicitly and never load before the inbox is requested',async({page})=>{
  const social:string[]=[]
  page.on('request',req=>{if(req.url().includes('/api/social'))social.push(req.method())})
  await page.goto('/?demo')
  await page.getByText(en.skip).click()
  async function settings(){
    await page.locator('.dock button').last().click()
    await page.locator('.myProfile .pageTabs button').last().click()
  }
  await settings()
  await page.getByRole('button',{name:en.codePrefs}).click()
  await page.getByRole('button',{name:en.createCircle}).click()
  await expect(page.getByLabel(en.pauseFriends)).toBeVisible()
  await settings()
  expect(social).toEqual([])
  await page.getByRole('button',{name:en.inboxPrefs}).click()
  await page.getByLabel('Username',{exact:true}).fill('test'+Math.random().toString(36).slice(2,9))
  await page.getByRole('button',{name:'Create local account'}).click()
  await expect(page.getByLabel('Allow exact username search')).not.toBeChecked()
  await page.getByLabel(en.boardUpdates).uncheck()
  await page.getByLabel(en.boardInbox).uncheck()
  await page.reload()
  await expect(page.locator('.inboxJump')).toHaveCount(0)
  await settings()
  await page.getByRole('button',{name:en.inboxPrefs}).click()
  await expect(page.getByLabel(en.boardUpdates)).not.toBeChecked()
  await expect(page.getByLabel(en.boardInbox)).not.toBeChecked()
  await page.evaluate(()=>fetch('/api/social',{method:'POST',headers:{'X-Arena-Social':'1','Content-Type':'application/json'},body:JSON.stringify({action:'erase'})}))
})
test('optional intent survives refresh, changes the objective and opens the requested quest type',async({page})=>{
  await page.setViewportSize({width:320,height:780})
  await page.goto('/?demo')
  await page.getByText(en.discover).click()
  await page.locator('.tune summary').click()
  await page.getByLabel(en.goalPrompt).selectOption('gentle')
  await page.getByLabel(en.stylePrompt).selectOption('eventStyle')
  await page.getByText(en.enter).click()
  await page.reload()
  await expect(page.locator('.objective')).toContainText(en.gentle)
  await page.locator('.objective .link').click()
  await expect(page.locator('.edition')).toBeVisible()
  await page.locator('.dock button').last().click()
  await page.getByText(en.settings,{exact:true}).click()
  for(const name of [en.largeText,en.contrast,en.comfort])await page.getByLabel(name,{exact:true}).check()
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/largeText/)
  for(const index of [0,1,2,3,4]){
    await page.locator('.dock button').nth(index).click()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  }
})
