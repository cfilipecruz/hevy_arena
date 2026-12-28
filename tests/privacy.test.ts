import {test,expect} from 'vitest'
import app from '../worker'

test.each([['/privacy','en','12 months'],['/privacy/pt-PT','pt-PT','12 meses']])('anonymous notice %s',async(path,lang,period)=>{
  const response=await app.request('https://example.org'+path)
  expect(response.status).toBe(200)
  expect(response.headers.get('set-cookie')).toBeNull()
  expect(response.headers.get('Content-Type')).toContain('text/html')
  const body=await response.text()
  expect(body).toContain('<html lang="'+lang+'"')
  expect(body).toContain(period)
  expect(body).toContain('href="/privacy/pt-PT"')
  expect(body).toContain('href="/privacy"')
  expect(body).not.toContain('mailto:')
})

test('verified publication details are escaped and require both translations',async()=>{
  const config={PRIVACY_CONTROLLER:'A & B',PRIVACY_EMAIL:'rights@example.org',PRIVACY_TRANSFERS:'English safeguards'}
  const page=async()=>(await app.request('https://example.org/privacy/pt-PT',{},config)).text()
  expect(await page()).not.toContain('mailto:')
  Object.assign(config,{PRIVACY_TRANSFERS_PT:'Garantias confirmadas'})
  const result=await page()
  expect(result).toContain('A &amp; B')
  expect(result).toContain('mailto:rights@example.org')
  expect(result).toContain('Garantias confirmadas')
})
