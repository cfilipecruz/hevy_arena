import {test,expect} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}
import {setup,cookie,origin} from './privateFixture'
import app from '../worker'
import {hash} from '../worker/identity'

test('signed-in progress survives a fresh browser, never fabricates lifts and deletes on disconnect',async({browser})=>{
  const {db,env}=await setup()
  const session=await hash(cookie)
  const insert=db.prepare('INSERT INTO activity VALUES (?,?,?,1)')
  for(let i=1;i<=38;i++)insert.run(session,'fixture-'+i,Date.UTC(2025,0,i,10))
  async function login(){
    const page=await browser.newPage({viewport:{width:375,height:840}})
    // Playwright substitutes the authenticated boundary only. The real router, D1
    // queries, scoring, permission checks and rendering still run.
    await page.route('**/api/auth/hevy/**',async route=>{
      const req=route.request()
      const body=req.postData()??''
      const response=await app.request(origin+new URL(req.url()).pathname,{
        method:req.method(),headers:{Origin:origin,Cookie:'local-session='+cookie,
          'X-Arena-Portrait':'1','Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body))},
        body:body||undefined
      },env)
      await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
    })
    await page.goto('/#connected')
    return page
  }
  const first=await login()
  await first.getByText(en.accountEnable,{exact:true}).click()
  await first.getByRole('button',{name:en.accountSave}).click()
  await expect(first.locator('summary').filter({hasText:en.accountSaved})).toBeVisible()
  await first.getByRole('button',{name:en.skip}).click()
  await first.locator('nav').getByText(en.missions).click()
  const quest=first.locator('.quests details.studio').first()
  await quest.locator('summary').click()
  await expect(quest.locator('select').nth(1).locator('option')).toHaveCount(3)
  await quest.locator('select').first().selectOption({index:1})
  await quest.getByRole('button',{name:/Set target/}).click()
  await expect(quest).toContainText('Goal stamp')
  await first.locator('nav').getByText(en.profile).click()
  await expect(first.getByText('Bench press',{exact:true})).toHaveCount(0)
  const locker=first.locator('section.studio')
  await locker.locator('summary').last().click()
  await locker.locator('select').last().selectOption('stamp')
  await expect(first.locator('.lockerBand')).toContainText('Goal stamp')
  await first.close()
  const second=await login()
  await expect(second.locator('.lockerBand')).toContainText('Goal stamp')
  await second.reload()
  await expect(second.locator('.lockerBand')).toContainText('Goal stamp')
  await second.locator('nav').getByText(en.missions).click()
  await second.getByRole('button',{name:en.weeklyCard}).first().click()
  await expect(second.locator('.paper svg[role="img"]').first()).toContainText('Goal stamp')
  const download=second.waitForEvent('download')
  await second.getByRole('button',{name:/SVG/}).click()
  await download
  await second.locator('#account summary').click()
  second.on('dialog',dialog=>dialog.accept())
  await second.getByRole('button',{name:en.disconnect,exact:true}).click()
  await expect(second.getByText(en.deleted,{exact:false})).toBeVisible()
  expect(db.prepare('SELECT count(*) AS n FROM private_progress').get()?.n).toBe(0)
  await second.close()
  db.close()
})
