import {test,expect,type Page} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}

const click=(p:Page,name:string)=>p.getByRole('button',{name,exact:true}).click()
const code=(p:Page)=>p.locator('.sendCode textarea').inputValue()
async function review(p:Page,value:string){
  await p.getByLabel(en.pasteFriend).fill(value)
  await click(p,en.readCode)
}
test('independent contacts, group replies, replay rejection, rematches and blocking across devices',async({browser})=>{
  const pages=await Promise.all([320,390,1100].map(width=>browser.newPage({viewport:{width,height:900}})))
  const host=pages[0]!,a=pages[1]!,b=pages[2]!
  const api:string[]=[]
  try{
    for(const p of pages){
      p.on('request',req=>{if(req.url().includes('/api/'))api.push(req.method())})
      await p.goto('/?circle')
      await click(p,en.createCircle)
      await expect(p.getByText(en.friendEmpty)).toBeVisible()
    }
    for(const guest of [a,b]){
      await click(host,en.makeInvite)
      const msg=await code(host)
      await guest.goto('/?circle#friend='+msg)
      await expect(guest.getByLabel(en.pasteFriend)).toHaveValue(msg)
      expect(guest.url()).not.toContain('#')
      await click(guest,en.readCode)
      await click(guest,en.acceptAsk)
      await review(host,await code(guest))
      await click(host,en.recordReply)
    }
    await host.reload()
    await expect(host.locator('.member')).toHaveCount(2)
    for(const box of await host.locator('.member input').all())await box.check()
    await host.getByLabel(en.roundGoal).selectOption('gratitude')
    await host.getByLabel(en.roundLength).selectOption('3')
    await click(host,en.startRound+' · 2')
    const invite=await code(host)
    await review(b,invite)
    await expect(b.getByRole('alert')).toBeVisible()
    await review(a,invite)
    await expect(a.locator('.sendCode')).toContainText(en.roundGratitude)
    await click(a,en.roundThanksDo)
    const response=await code(a)
    await review(host,response)
    await click(host,en.recordReply)
    await review(host,response)
    await expect(host.getByRole('alert')).toBeVisible()
    await host.locator('.chain button').click()
    await review(b,await code(host))
    await click(b,en.roundThanksDo)
    await review(host,await code(b))
    await click(host,en.recordReply)
    await host.getByText(en.badgeLabel,{exact:true}).click()
    await expect(host.getByText(en.chainPin)).toBeVisible()
    await expect(host.locator('.chain')).toContainText(en.thanksPin)
    await click(host,en.rematch)
    await expect(host.locator('.chain').first()).toContainText(en.roundGratitude)
    await expect(host.locator('.chain')).toHaveCount(2)
    await host.locator('header select').selectOption('pt-PT')
    await host.screenshot({path:'test-results/friends.png',fullPage:true})
    expect(await host.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await a.locator('.member summary').click()
    await click(a,en.ban)
    await review(a,await code(host))
    await expect(a.getByRole('alert')).toBeVisible()
    expect(api).toEqual([])
  }finally{await Promise.all(pages.map(p=>p.close()))}
})
