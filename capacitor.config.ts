/**
 * Capacitor Mobile Store Packaging Config (iOS App Store & Google Play Store)
 * Usage when expanding from PWA to Native Store distribution:
 *   npm install -D @capacitor/cli @capacitor/core @capacitor/ios @capacitor/android
 *   npm run build && npx cap sync
 */
const config = {
  appId: 'ai.girevoyjudge.app',
  appName: 'GirevoyJudge AI',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
  },
  ios: {
    contentInset: 'automatic',
    allowsLinkPreview: false,
  },
};

export default config;
