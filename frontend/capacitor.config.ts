import type { CapacitorConfig } from '@capacitor/cli';

const isDevAndroid = process.env.CAPACITOR_DEV_SERVER === 'true';

const config: CapacitorConfig = {
  appId: 'com.aitempleexplorer.app',
  appName: 'AI Temple Explorer',
  webDir: 'dist',
  server: {
    androidScheme: isDevAndroid ? 'http' : 'https',
    cleartext: isDevAndroid,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1400,
      launchAutoHide: true,
      backgroundColor: '#07221B',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: false,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0B3328',
      overlaysWebView: false,
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#07221B',
    loggingBehavior: 'none',
  },
};

export default config;
