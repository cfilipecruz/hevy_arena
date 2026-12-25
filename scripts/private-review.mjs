// Windows pilot. Never pass private input in arguments, URLs, environment or files.
import { build } from 'vite'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { stdin } from 'node:process'

const check = process.argv[2] === '--check'
const bundle = await build({mode:'private-review',logLevel:'error',build:{write:false}})
const files = new Map(bundle.output.map(file=>['/'+file.fileName,file.source ?? file.code]))
const token = randomBytes(32).toString('hex')
let payload
if (check) {
  payload = JSON.stringify(Array.from({length:25},(_,i)=>new Date(2025,0,i+1,7).getTime()))
} else {
  if (!stdin.isTTY) throw new Error('Requires a private terminal')
  stdin.setRawMode(true)
  console.log('Ready for private input')
  const timeout = setTimeout(()=>process.exit(1),90000)
  payload = await new Promise(resolve=>{
    let input = ''
    stdin.on('data', chunk=>{
      input += chunk.toString()
      if (input.length>65536 || !/^[0-9,\[\]\r\n]+$/.test(input)) process.exit(1)
      if (input.includes(']')) resolve(input.trim())
    })
  })
  clearTimeout(timeout)
  stdin.pause()
  stdin.removeAllListeners('data')
  stdin.setRawMode(false)
  try {
    const times = JSON.parse(payload)
    if (!Array.isArray(times) || times.length>4096 || times.some(t=>!Number.isSafeInteger(t)||t<=0||t>Date.now())) process.exit(1)
  } catch { process.exit(1) }
}
let origin
const server=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'")
  if ('http://'+req.headers.host !== origin) return res.writeHead(403).end()
  if(req.method==='POST' && req.url==='/snapshot' && payload && req.headers.origin===origin && req.headers['x-review']===token){
    res.writeHead(200,{'Content-Type':'application/json','Connection':'close'}).end(payload)
    payload = undefined
    server.close()
    return
  }
  const path = req.url==='/'?'/index.html':req.url
  if(req.method!=='GET'||!files.has(path)) return res.writeHead(404).end()
  const mime = path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'text/javascript'
  res.writeHead(200,{'Content-Type':mime+'; charset=utf-8'}).end(files.get(path))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
origin = 'http://127.0.0.1:'+server.address().port
const url = origin+'/#'+token
const timer = setTimeout(()=>process.exit(1),60000)
server.once('close',()=>{clearTimeout(timer);console.log('Snapshot delivered. Local listener closed.')})
if(check){
  const { chromium } = await import('@playwright/test')
  const browser = await chromium.launch({channel:'chrome'})
  try{
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    const denied = await fetch(origin+'/snapshot',{method:'POST',headers:{Origin:origin}})
    if(denied.status!==404) throw new Error('Missing access check')
    await page.goto(url)
    await page.locator('.ceremony button').first().click()
    if(page.url()!==origin+'/' || payload) throw new Error('Snapshot not consumed')
    await page.locator('.ceremony button').first().click()
    await page.locator('footer button').click()
    await page.locator('main > [role=status]').waitFor()
    if(await page.locator('.record,.panels,.hero').count()) throw new Error('Review still visible')
  }finally{await browser.close()}
}else{
  const open=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command','Start-Process -FilePath $env:ARENA_LOCAL_TAB'],
    {windowsHide:true,stdio:'ignore',env:{...process.env,ARENA_LOCAL_TAB:url}})
  open.on('exit',code=>{if(code)process.exit(1)})
}
