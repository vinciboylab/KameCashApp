import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kamecash',
  appName: 'KameCash',
  webDir: 'www',
  plugins: {
    ScreenOrientation: {
      orientation: "portrait"
    }
  }
};

export default config;
