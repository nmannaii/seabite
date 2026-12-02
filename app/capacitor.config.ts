import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'org.seabite.app',
  appName: 'Seabite',
  webDir: 'dist/app/browser',
  plugins: {
    // Background alerts (plan Task 31): wakes about every hour; the runner works only at 06, 13 and 19 h.
    BackgroundRunner: {
      label: 'org.seabite.alerts',
      src: 'runners/alerts-runner.js',
      event: 'checkAlerts',
      repeat: true,
      interval: 60,
      autoStart: true,
    },
  },
};

export default config;
