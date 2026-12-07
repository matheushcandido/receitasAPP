import type { ExpoConfig } from 'expo/config';

// No EAS, os arquivos do Firebase chegam como variáveis de ambiente do tipo "file".
const googleServicesFile = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
const googleServicesPlist = process.env.GOOGLE_SERVICES_PLIST ?? './GoogleService-Info.plist';

const config: ExpoConfig = {
  name: 'Receitas',
  slug: 'receitas',
  scheme: 'receitas',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: 'com.matheus.receitas',
    supportsTablet: true,
    googleServicesFile: googleServicesPlist,
    infoPlist: {
      NSCameraUsageDescription: 'Usamos a câmera para fotografar suas receitas.',
      NSPhotoLibraryUsageDescription: 'Usamos suas fotos para importar receitas.',
    },
  },
  android: {
    package: 'com.matheus.receitas',
    googleServicesFile,
    adaptiveIcon: {
      backgroundColor: '#FFF4E8',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    '@react-native-firebase/app',
    '@react-native-firebase/auth',
    '@react-native-firebase/app-check',
    '@react-native-google-signin/google-signin',
    [
      'expo-image-picker',
      {
        cameraPermission: 'Usamos a câmera para fotografar suas receitas.',
        photosPermission: 'Usamos suas fotos para importar receitas.',
      },
    ],
    [
      'expo-build-properties',
      {
        // React Native Firebase exige frameworks estáticos no iOS.
        ios: { useFrameworks: 'static' },
        // O Firebase Android (BoM 35) é compilado com Kotlin 2.4; o padrão do Expo 58 é 2.2.
        // 2.4.20 é a mais nova com plugins de compilação do Expo publicados (2.4.21 não tem).
        android: { kotlinVersion: '2.4.20' },
      },
    ],
  ],
  experiments: { typedRoutes: true },
  owner: 'matheushcandido2',
  extra: {
    eas: { projectId: '41858610-8123-4683-897c-316bfc7dfe17' },
  },
};

export default config;
