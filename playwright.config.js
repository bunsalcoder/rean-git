const { defineConfig } = require("@playwright/test");

const PORT = Number(process.env.PLAYWRIGHT_PORT || 4174);
const BASE_URL = `http://127.0.0.1:${PORT}`;

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: BASE_URL,
    headless: true,
  },
  webServer: {
    command: `python3 -m http.server ${PORT}`,
    cwd: "./web",
    url: BASE_URL,
    reuseExistingServer: Boolean(process.env.PLAYWRIGHT_REUSE_SERVER),
  },
});
