import { defineConfig } from '@playwright/test';

const PORT = 5173;
const phone = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // Six browsers with animations at once overload an ordinary computer.
  workers: 3,
  timeout: 40_000,
  expect: { timeout: 5_000 },
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Chrome from this computer, nothing to download.
    channel: 'chrome',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npm run dev -w @durak/app -- --port ${PORT} --strictPort`,
    port: PORT,
    // Vite allows one server per project, so the running one is used.
    reuseExistingServer: true,
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, ...phone } },
    { name: 'small phone', use: { viewport: { width: 360, height: 640 }, ...phone } },
    { name: 'computer', use: { viewport: { width: 1280, height: 800 } } },
  ],
});
