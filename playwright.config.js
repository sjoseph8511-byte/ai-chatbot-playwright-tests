// @ts-check
const { defineConfig, devices } = require('@playwright/test');

const PORT = Number(process.env.PORT) || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Retry once in CI so a rare slow response doesn't fail the build,
  // but the report still marks the test as "flaky" so it gets looked at.
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] },
      // API and unit tests don't need a second browser.
      testIgnore: [/api\.spec\.js/, /\.unit\.spec\.js/],
    },
  ],
  // Starts the demo chatbot automatically. Skipped when BASE_URL points elsewhere.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'node demo-chatbot/server.js',
        url: `${BASE_URL}/health`,
        reuseExistingServer: !process.env.CI,
        env: { PORT: String(PORT), BOT_MODE: process.env.BOT_MODE || 'correct' },
      },
});
