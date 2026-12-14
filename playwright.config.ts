import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  timeout: 60000,
  reporter: 'line',
  expect: { timeout: 5000 },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4175 --strictPort',
    url: 'http://127.0.0.1:4175',
  },
  use: {
    baseURL: 'http://127.0.0.1:4175',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    actionTimeout: 6000,
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'iPhone 13', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
    {
      name: 'Chromium mobile',
      use: {
        ...devices['Pixel 5'],
        browserName: 'chromium',
        launchOptions: { executablePath: process.env.CHROMIUM_PATH },
      },
    },
  ],
})
