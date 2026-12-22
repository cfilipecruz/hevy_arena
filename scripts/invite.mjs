import { createHash, randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const origin = 'https://hevy-arena.fromfilipecruz.workers.dev'
const ticket = randomBytes(32).toString('hex')
const digest = createHash('sha256').update(ticket).digest('hex')
const sql = "DELETE FROM oauth_states WHERE expires_at <= unixepoch(); " +
  "INSERT INTO oauth_states VALUES ('persist:" + digest + "', unixepoch()+3600);"
execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB',
  '--remote', '--command', sql], { stdio: 'inherit' })

if (process.argv.includes('--smoke')) {
  const base = origin + '/api/auth/hevy'
  const start = await fetch(base + '/start', {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'text/plain' }, body: ticket, redirect: 'error',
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
} else {
  mkdirSync('.tools', { recursive: true })
  writeFileSync('.tools/Hevy Arena Test.url', '[InternetShortcut]\r\nURL=' + origin + '/#test=' + ticket + '\r\n')
  console.log('Private shortcut ready in .tools for one hour.')
}
