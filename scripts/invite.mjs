import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { renderSVG } from 'uqr'
import { createHash, randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const origin = 'https://hevy-arena.fromfilipecruz.workers.dev'
const ticket = randomBytes(32).toString('hex')
const digest = createHash('sha256').update(ticket).digest('hex')
const sql = "DELETE FROM oauth_states WHERE expires_at <= unixepoch(); " +
  "INSERT INTO oauth_states VALUES ('persist:" + digest + "', unixepoch()+3600);"
const wrangler = createRequire(import.meta.url).resolve('wrangler/package.json').replace(/package\.json$/, 'bin/wrangler.js')
execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'DB',
  '--remote', '--command', sql], { stdio: 'pipe' })

if (process.argv.includes('--smoke')) {
  const base = origin + '/api/auth/hevy'
  const access = await (await fetch(base + '/access')).json()
  const scope = access.pilot ? 'sync' : access.welcome ? 'welcome' : 'portrait'
  const start = await fetch(base + '/start', {
    method: 'POST', headers: { Origin: origin, 'X-Arena-Consent': scope, 'Content-Type': 'text/plain' }, body: ticket, redirect: 'error',
  })
  if (!start.ok) throw new Error('Start failed ' + start.status)
  const url = new URL((await start.json()).url)
  if (url.origin !== 'https://hevy.com' || url.pathname !== '/oauth/authorize' ||
      url.searchParams.get('redirect_uri') !== base + '/callback' ||
      !url.searchParams.get('client_id') || !url.searchParams.get('state')) throw new Error('Invalid redirect')
  const cookie = start.headers.get('set-cookie')?.split(';')[0]
  if (!cookie) throw new Error('No browser binding')
  for (const result of ['declined', 'failed']) {
    const response = await fetch(base + '/callback?error=access_denied&state=' + url.searchParams.get('state'),
      { headers: { Cookie: cookie }, redirect: 'manual' })
    if (response.status !== 303 || new URL(response.headers.get('location'), origin).href !== origin + '/#' + result) {
      throw new Error('Unexpected callback result ' + response.status)
    }
  }
  console.log('Production start, denial and replay checks passed.')
} else if (process.argv.includes('--phone')) {
  // Private handoff. No external QR service, LAN listener, persistent page or terminal URL.
  const path = '/' + randomBytes(24).toString('hex')
  const server = createServer((request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Referrer-Policy', 'no-referrer')
    response.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    if (request.method !== 'GET' || request.headers.host !== host || request.url !== path || served) {
      response.writeHead(404).end()
      return
    }
    served = true
    const code = renderSVG(origin + '/#test=' + ticket, { border: 4 }).replace('<svg ', '<svg width="420" height="420" ')
    response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' })
    response.end('<!doctype html><title>Arena · Private test</title><h1>Scan with your phone</h1>' +
      '<p>One private invitation, valid for one hour. Close this tab after scanning. Do not share the code.</p>' + code)
    server.close()
  })
  let served = false
  let host
  server.listen(0, '127.0.0.1', () => {
    host = '127.0.0.1:' + server.address().port
    const url = 'http://' + host + path
    if (process.platform === 'win32') {
      execFileSync('powershell.exe', ['-NoProfile', '-Command', "Start-Process -FilePath '" + url + "'"], { windowsHide:true })
    } else {
      execFileSync(process.platform === 'darwin' ? 'open' : 'xdg-open', [url])
    }
  })
  setTimeout(() => server.close(), 60000).unref()
} else {
  mkdirSync('.tools', { recursive: true })
  writeFileSync('.tools/Hevy Arena Test.url', '[InternetShortcut]\r\nURL=' + origin + '/#test=' + ticket + '\r\n')
  console.log('Private shortcut ready in .tools for one hour.')
}
