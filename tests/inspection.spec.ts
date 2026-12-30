import {test,expect} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}
import pt from '../src/locales/pt-PT.json' with {type:'json'}

test('inspection from a fragment is anonymous, bilingual and clears personal fields on withdrawal',async({page})=>{
  const ref='c'.repeat(64)
  await page.setViewportSize({width:320,height:780})
  await page.emulateMedia({reducedMotion:'reduce'})
  let calls=0
  const unexpected:string[]=[]
  await page.route('**/api/**',route=>{
    const request=route.request()
    const path=new URL(request.url()).pathname
    if(path!=='/api/certificates/check'){
      unexpected.push(path.split('/')[2]??'')
      return route.abort()
    }
    expect(request.method()).toBe('POST')
    expect(request.url().includes(ref)).toBe(false)
    expect(request.headers().cookie).toBeUndefined()
    expect(request.headers().referer).toBeUndefined()
    expect(request.postDataJSON().code===ref).toBe(true)
    calls++
    if(calls>2)return route.fulfill({json:{status:'unpublished'}})
    return route.fulfill({json:{status:'valid',issuer:'Arena',alias:'Arena-local',
      tier:0,version:1,motif:'star',earned:18634,issued:1700000000,expires:1900000000}})
  })
  await page.goto('/?verify#receipt='+ref)
  await expect(page.getByRole('heading',{name:en.star})).toBeVisible()
  expect(new URL(page.url()).hash).toBe('')
  await page.locator('header select').selectOption('pt-PT')
  await expect(page.getByRole('heading',{name:pt.star})).toBeVisible()
  await expect(page.getByText('Arena-local')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByLabel(pt.lookupCode).press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toHaveText(pt.lookup_unpublished)
  await expect(page.locator('.inspectReceipt article')).toHaveCount(0)
  expect(unexpected).toEqual([])
})

test('the manual form supports a closed gate, a quota and a revoked result',async({page})=>{
  let count=0
  await page.route('**/api/certificates/check',route=>{
    count++
    if(count===1)return route.fulfill({status:404})
    if(count===2)return route.fulfill({status:429})
    return route.fulfill({json:{status:'revoked'}})
  })
  await page.goto('/?verify')
  const field=page.getByLabel(en.lookupCode)
  await field.fill('b'.repeat(64))
  for(const copy of [en.lookup_offline,en.lookup_limited,en.lookup_revoked]){
    await page.getByRole('button',{name:en.lookupButton}).click()
    await expect(page.getByRole('status')).toHaveText(copy)
  }
  await expect(page.locator('.inspectReceipt article')).toHaveCount(0)
})
