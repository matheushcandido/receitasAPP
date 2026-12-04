import { GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signOut, type User } from '@react-native-firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from '@react-native-firebase/firestore';
import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, db } from './firebase';

GoogleSignin.configure({ webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID });

type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut'; error?: string }
  | { status: 'signedIn'; user: User };

type AuthContextValue = AuthState & {
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const NOT_INVITED = 'Este e-mail ainda não foi convidado. Peça ao Matheus para liberar o acesso.';

/** Confere se o e-mail está em `allowlist/{email}`. As regras do Firestore fazem a mesma checagem. */
async function isInvited(user: User): Promise<boolean> {
  if (!user.email) return false;
  try {
    const snap = await getDoc(doc(db, 'allowlist', user.email.toLowerCase()));
    return snap.exists();
  } catch {
    // Sem permissão para ler = não está na lista.
    return false;
  }
}

async function upsertProfile(user: User) {
  await setDoc(
    doc(db, 'users', user.uid),
    {
      displayName: user.displayName ?? '',
      email: user.email?.toLowerCase() ?? '',
      photoURL: user.photoURL ?? '',
      lastLoginAt: serverTimestamp(),
    },
    { merge: true },
  );
}

async function fullSignOut() {
  await signOut(auth).catch(() => {});
  await GoogleSignin.signOut().catch(() => {});
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState((prev) => (prev.status === 'signedOut' ? prev : { status: 'signedOut' }));
        return;
      }
      if (!(await isInvited(user))) {
        await fullSignOut();
        setState({ status: 'signedOut', error: NOT_INVITED });
        return;
      }
      await upsertProfile(user).catch(() => {});
      setState({ status: 'signedIn', user });
    });
  }, []);

  const value: AuthContextValue = {
    ...state,
    async signIn() {
      try {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const response = await GoogleSignin.signIn();
        if (!isSuccessResponse(response)) return;
        const idToken = response.data.idToken;
        if (!idToken) throw new Error('O Google não retornou o token de login.');
        setState({ status: 'loading' });
        await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
      } catch (e) {
        setState({ status: 'signedOut', error: `Não foi possível entrar: ${(e as Error).message}` });
      }
    },
    signOut: fullSignOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return ctx;
}

export function useUser() {
  const ctx = useAuth();
  if (ctx.status !== 'signedIn') throw new Error('Usuário não autenticado.');
  return ctx.user;
}
