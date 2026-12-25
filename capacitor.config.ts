// Capacitor Configuration for Apple iOS (App Store) & Android
// On macOS with Xcode: npm run build:app && npx cap add ios && npx cap sync ios && npx cap open ios
export default {
  appId: 'tr.fetih.akin',
  appName: 'Türkiye Fethi',
  webDir: 'dist-app',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
    preferredContentMode: 'mobile',
    backgroundColor: '#071a21',
  },
  android: {
    backgroundColor: '#071a21',
  },
}
