// @ts-check
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  use: {
    baseURL: 'http://localhost:8000',
    headless: false,
    viewport: { width: 1280, height: 800 },
  },
  testDir: './tests',
  timeout: 30000,
  retries: 0,
});
