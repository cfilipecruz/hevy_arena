import {test,expect} from 'vitest'
import app from '../worker'

const local='http://127.0.0.1:8787'
function call(origin:string,source:string,body='{}',marker='1'){
  return app.request(origin+'/api/social',{method:'POST',headers:{Origin:source,'Content-Type':'application/json','X-Arena-Social':marker},body})
}
test('social routes fail closed on nonlocal hosts, forged origins and missing request markers',async()=>{
  const deployed='https://hevy-arena.fromfilipecruz.workers.dev'
  expect((await call(deployed,deployed)).status).toBe(404)
  expect((await call(local,'https://example.org')).status).toBe(403)
  expect((await call(local,local,'{}','')).status).toBe(403)
  expect((await call(local,local,' '.repeat(1025))).status).toBe(413)
  expect((await call(local,local,'{')).status).toBe(400)
})
