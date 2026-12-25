import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, getFriendlyFirebaseError } from '../lib/firebase';
import type { AdminUser } from '../types/quiz';

export interface AuthState {
  user: User | null;
  adminProfile: AdminUser | null;
  isAdmin: boolean;
  authReady: boolean;
  checkingAdmin: boolean;
  adminCheckFailed: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  refreshAdminCheck: () => Promise<void>;
}

type VerifyAdminResult =
  | { status: 'admin'; profile: AdminUser }
  | { status: 'not-admin' }
  | { status: 'offline-error' };

async function verifyAdminDoc(user: User | null): Promise<VerifyAdminResult> {
  if (!user) return { status: 'not-admin' };
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (!snap.exists()) return { status: 'not-admin' };
    const data = snap.data() as { email?: string; role?: string };
    return {
      status: 'admin',
      profile: {
        uid: user.uid,
        email: data.email || user.email || '',
        role: 'admin',
      },
    };
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    if (
      (typeof navigator !== 'undefined' && !navigator.onLine) ||
      raw.includes('offline') ||
      raw.includes('unavailable') ||
      raw.includes('network')
    ) {
      return { status: 'offline-error' };
    }
    return { status: 'not-admin' };
  }
}

export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [adminCheckFailed, setAdminCheckFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyVerifyResult = useCallback((result: VerifyAdminResult) => {
    if (result.status === 'admin') {
      setAdminProfile(result.profile);
      setAdminCheckFailed(false);
    } else if (result.status === 'offline-error') {
      setAdminProfile(null);
      setAdminCheckFailed(true);
    } else {
      setAdminProfile(null);
      setAdminCheckFailed(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (nextUser) {
        setCheckingAdmin(true);
        const result = await verifyAdminDoc(nextUser);
        if (active) {
          applyVerifyResult(result);
          setCheckingAdmin(false);
          setAuthReady(true);
        }
      } else {
        setAdminProfile(null);
        setAdminCheckFailed(false);
        setCheckingAdmin(false);
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [applyVerifyResult]);

  const signIn = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setCheckingAdmin(true);
      const result = await verifyAdminDoc(cred.user);
      applyVerifyResult(result);
      setCheckingAdmin(false);
    } catch (err) {
      const message = getFriendlyFirebaseError(err);
      setError(message);
      throw new Error(message);
    }
  }, [applyVerifyResult]);

  const logOut = useCallback(async () => {
    setError(null);
    await signOut(auth);
    setAdminProfile(null);
    setAdminCheckFailed(false);
  }, []);

  const refreshAdminCheck = useCallback(async () => {
    if (!auth.currentUser) return;
    setCheckingAdmin(true);
    const result = await verifyAdminDoc(auth.currentUser);
    applyVerifyResult(result);
    setCheckingAdmin(false);
  }, [applyVerifyResult]);

  // Automatically retry admin verification when connection returns
  useEffect(() => {
    if (!adminCheckFailed) return;
    const handleOnline = () => {
      void refreshAdminCheck();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [adminCheckFailed, refreshAdminCheck]);

  return {
    user,
    adminProfile,
    isAdmin: Boolean(adminProfile),
    authReady,
    checkingAdmin,
    adminCheckFailed,
    error,
    signIn,
    logOut,
    refreshAdminCheck,
  };
}
