import { defineConfig } from '@playwright/test';

const PORT = 5173;
const DEVICES = 'devices.spec.ts';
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
    // Changes the size of the screen itself.
    { name: 'all devices', testMatch: DEVICES, use: { ...phone, deviceScaleFactor: 1 } },
    {
      name: 'phone',
      testIgnore: DEVICES,
      use: { viewport: { width: 390, height: 844 }, ...phone },
    },
    {
      name: 'small phone',
      testIgnore: DEVICES,
      use: { viewport: { width: 360, height: 640 }, ...phone },
    },
    // Everything is bigger here than on a phone.
    {
      name: 'tablet',
      testMatch: 'game.spec.ts',
      use: { viewport: { width: 820, height: 1180 }, ...phone, deviceScaleFactor: 1 },
    },
    {
      name: 'computer',
      testIgnore: DEVICES,
      use: { viewport: { width: 1280, height: 800 } },
    },
  ],
});
