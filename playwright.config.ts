import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173/bookdunaver/'
export default defineConfig({
  testDir: './tests',
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: { executablePath: process.env.BOOKDU_CHROMIUM_PATH },
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
})
