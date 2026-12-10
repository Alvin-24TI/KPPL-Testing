const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  testMatch: ["**/*.integration.spec.js", "**/*.e2e.spec.js"],
  timeout: 30000,
  fullyParallel: false,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5173",
    headless: true,
    viewport: { width: 1280, height: 800 },
  },
  webServer: [
    {
      command: "node tests/helpers/testServer.js",
      port: 3001,
      reuseExistingServer: true,
      timeout: 15000,
    },
    {
      command: "npm run dev --prefix frontend -- --port 5173",
      port: 5173,
      reuseExistingServer: true,
      timeout: 30000,
    },
  ],
});
