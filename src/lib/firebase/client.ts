"use client";

import { getPublicFirebaseEnv } from "@/lib/env";

export interface FirebaseSignInResult {
  uid: string;
  email: string;
  displayName?: string;
  idToken: string;
}

interface FirebaseModularApp {
  initializeApp: (config: Record<string, string>) => unknown;
  getApps: () => unknown[];
  getApp: () => unknown;
}

interface FirebaseModularAuth {
  getAuth: (app?: unknown) => unknown;
  GoogleAuthProvider: new () => unknown;
  signInWithPopup: (
    auth: unknown,
    provider: unknown
  ) => Promise<{
    user: {
      uid: string;
      email: string | null;
      displayName: string | null;
      getIdToken: () => Promise<string>;
    };
  }>;
  signOut: (auth: unknown) => Promise<void>;
}

let cachedModules: {
  appMod: FirebaseModularApp;
  authMod: FirebaseModularAuth;
} | null = null;

async function loadFirebaseModules() {
  if (cachedModules) return cachedModules;

  const firebaseAppUrl =
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
  const firebaseAuthUrl =
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

  const [appMod, authMod] = await Promise.all([
    import(/* webpackIgnore: true */ firebaseAppUrl) as Promise<FirebaseModularApp>,
    import(/* webpackIgnore: true */ firebaseAuthUrl) as Promise<FirebaseModularAuth>,
  ]);

  cachedModules = { appMod, authMod };
  return cachedModules;
}

/**
 * Triggers Firebase Google Sign-In popup when NEXT_PUBLIC_FIREBASE_* env vars
 * are configured. Returns null if Firebase is not configured so existing
 * Supabase Auth / fallback sign-in flows remain intact.
 */
export async function signInWithFirebaseGoogle(): Promise<FirebaseSignInResult | null> {
  const { apiKey, authDomain, projectId, isConfigured } =
    getPublicFirebaseEnv();
  if (!isConfigured) return null;

  const { appMod, authMod } = await loadFirebaseModules();
  const app =
    appMod.getApps().length > 0
      ? appMod.getApp()
      : appMod.initializeApp({
          apiKey,
          authDomain: authDomain || `${projectId}.firebaseapp.com`,
          projectId,
        });

  const auth = authMod.getAuth(app);
  const provider = new authMod.GoogleAuthProvider();
  const credential = await authMod.signInWithPopup(auth, provider);
  const idToken = await credential.user.getIdToken();

  return {
    uid: credential.user.uid,
    email: credential.user.email ?? "",
    displayName: credential.user.displayName ?? undefined,
    idToken,
  };
}

export async function signOutFirebase(): Promise<void> {
  const { isConfigured } = getPublicFirebaseEnv();
  if (!isConfigured || !cachedModules) return;
  try {
    const auth = cachedModules.authMod.getAuth();
    await cachedModules.authMod.signOut(auth);
  } catch {
    // Ignore non-fatal client signout failures
  }
}
