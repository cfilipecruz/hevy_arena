import { expect, test } from 'vitest'
import app from '../worker'
import en from '../src/locales/en.json'
import {resources} from '../src/languages'

test('health is static and never cached', async () => {
  const response = await app.request('/api/health?code=private')
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual({ service: 'hevy-arena', status: 'ok' })
})

test('unknown paths and unsupported methods fail without echoing input', async () => {
  for (const [path, method] of [['/api/auth/hevy/callback?code=private','GET'], ['/api/health','POST']] as const) {
    const response = await app.request(path, { method })
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'not_found' })
  }
})

test('all six locales preserve game labels and interpolation fields',()=>{
  const keys=Object.keys(en).sort()
  const tokens=(text:string)=>text.match(/{{[^}]+}}/g)?.sort()??[]
  expect(Object.keys(resources)).toHaveLength(6)
  for(const {translation} of Object.values(resources)){
    expect(Object.keys(translation).sort()).toEqual(keys)
    for(const key of keys as (keyof typeof en)[]){
      expect(translation[key].trim(),key).toBeTruthy()
      expect(tokens(translation[key]),key).toEqual(tokens(en[key]))
    }
  }
})
