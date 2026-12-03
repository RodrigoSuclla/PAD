import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'pe.edu.pucp.padduo',
  appName: 'PAD Duo 1EST20',
  webDir: 'dist',
  android: {
    backgroundColor: '#FFFFFF',
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'LIGHT',
      backgroundColor: '#58CC02',
    },
  },
};

export default config;
