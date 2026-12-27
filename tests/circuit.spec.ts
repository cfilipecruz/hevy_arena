import {test,expect} from '@playwright/test'
import en from '../src/locales/en.json' with {type:'json'}
import pt from '../src/locales/pt-PT.json' with {type:'json'}

test('the header leads to a private season, an isolated exhibition and the actual event',async({page})=>{
  const requests:string[]=[]
  page.on('request',req=>{if(req.url().includes('/api/'))requests.push(req.method())})
  await page.goto('/?demo')
  await page.getByText(en.skip).click()
  for(const [language,copy] of [['en',en],['pt-PT',pt]] as const){
    await page.locator('header select').selectOption(language)
    await page.getByRole('button',{name:copy.seasons,exact:true}).click()
    await expect(page.locator('.seasonNav')).toHaveAttribute('aria-current','page')
    await expect(page.locator('.seasonArt')).toContainText('132')
    for(const width of [320,390,820,1280]){
      await page.setViewportSize({width,height:900})
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await page.screenshot({path:'test-results/circuit-'+language+width+'.png'})
    }
    await page.locator('.exhibition summary').click()
    await expect(page.locator('.exhibition li')).toHaveCount(3)
    await page.getByText(copy.openBoard).click()
    await expect(page.locator('.exhibition li')).toHaveCount(6)
    await page.getByText(copy.tryRelay).click()
    await expect(page.locator('.exhibition')).toContainText('11/11')
    await expect(page.locator('.seasonArt')).toContainText('132')
    await page.locator('.seasonPair button').click()
    await expect(page.locator('.edition')).toBeVisible()
    await page.goBack()
    await expect(page.locator('.seasonArt')).toBeVisible()
    await page.locator('.dock button').first().click()
  }
  expect(requests).toEqual([])
})
