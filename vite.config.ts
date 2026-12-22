import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'arena-build-revision',
      apply: 'build',
      transformIndexHtml() {
        const sha = process.env.WORKERS_CI_COMMIT_SHA
        if (!sha || !/^[a-f0-9]{40}$/i.test(sha)) return []
        return [{ tag: 'meta', attrs: { name: 'arena-revision', content: sha.slice(0, 12) } }]
      },
    },
  ],
  test: { include: ['tests/**/*.test.ts'] },
})
