import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:8787'
export default defineConfig({
  testMatch: '**/tests/*.spec.ts',
  workers: 1,
  use: { baseURL, channel: 'chrome' },
  webServer: {
    command: 'wrangler dev --local --ip 127.0.0.1 --port 8787 --show-interactive-dev-session=false',
    url: baseURL + '/api/health',
    timeout: 60000,
  },
})
