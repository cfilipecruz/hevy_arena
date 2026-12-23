import { test, expect } from '@playwright/test'
import en from '../src/locales/en.json' with { type: 'json' }
import pt from '../src/locales/pt-PT.json' with { type: 'json' }

for (const width of [320,390,768,1440]) {
  test('Night Press sample at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:900})
    await page.emulateMedia({reducedMotion: 'reduce'})
    const api: string[] = []
    page.on('request', r=>{ if(r.url().includes('/api/')) api.push(r.method()) })
    await page.goto('/?demo')
    for (const [locale,copy] of [['en',en],['pt-PT',pt]] as const) {
      await page.getByRole('combobox').selectOption(locale)
      const click = (name:string) => page.getByRole('button',{name}).click()
      const fits = async () => expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await click(copy.home)
      await expect(page.locator('.art svg')).toHaveCSS('animation-name','none')
      await fits()
      await page.screenshot({path:'test-results/home-'+locale+width+'.png',fullPage:true})
      await click(copy.switchProfile)
      await fits()
      const reveal = page.getByRole('button',{name:copy.reveal})
      await reveal.click()
      await expect(page.getByRole('dialog')).toHaveAccessibleName(copy.crown)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button',{name:copy.replay})).toBeFocused()
      await click(copy.collection)
      await fits()
      await click(copy.bolt)
      await expect(page.getByRole('dialog')).toContainText(copy.boltInfo)
      await click(copy.close)
      await click(copy.missions)
      await fits()
      await expect(page.getByRole('progressbar')).toHaveCount(3)
    }
    expect(api).toEqual([])
  })
}
