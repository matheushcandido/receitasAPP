import { getApp } from '@react-native-firebase/app';
import {
  initializeAppCheck,
  ReactNativeFirebaseAppCheckProvider,
} from '@react-native-firebase/app-check';
import { getAuth } from '@react-native-firebase/auth';
import { getFirestore } from '@react-native-firebase/firestore';
import { getAI, getGenerativeModel, GoogleAIBackend, type GenerativeModel } from '@react-native-firebase/ai';

export const app = getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);

/**
 * App Check é obrigatório para o Firebase AI Logic.
 * - APK instalado fora da Play Store: use "debug" com um token registrado no console.
 * - App publicado na Play Store: use "playIntegrity".
 */
const androidProvider =
  process.env.EXPO_PUBLIC_APPCHECK_ANDROID_PROVIDER === 'playIntegrity' ? 'playIntegrity' : 'debug';
const debugToken = process.env.EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN || undefined;

const appCheckProvider = new ReactNativeFirebaseAppCheckProvider();
appCheckProvider.configure({
  android: { provider: androidProvider, debugToken },
  apple: {
    provider: __DEV__ ? 'debug' : 'appAttestWithDeviceCheckFallback',
    debugToken,
  },
});

export const appCheck = initializeAppCheck(app, {
  provider: appCheckProvider,
  isTokenAutoRefreshEnabled: true,
});

const ai = getAI(app, { backend: new GoogleAIBackend(), appCheck, auth });

export const GEMINI_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.5-flash-lite';

export function getModel(params: Omit<Parameters<typeof getGenerativeModel>[1], 'model'>): GenerativeModel {
  return getGenerativeModel(ai, { model: GEMINI_MODEL, ...params });
}
