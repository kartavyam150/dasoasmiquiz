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
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  refreshAdminCheck: () => Promise<void>;
}

async function verifyAdminDoc(user: User | null): Promise<AdminUser | null> {
  if (!user) return null;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data() as { email?: string; role?: string };
    return {
      uid: user.uid,
      email: data.email || user.email || '',
      role: 'admin',
    };
  } catch {
    return null;
  }
}

export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (nextUser) {
        setCheckingAdmin(true);
        const profile = await verifyAdminDoc(nextUser);
        if (active) {
          setAdminProfile(profile);
          setCheckingAdmin(false);
          setAuthReady(true);
        }
      } else {
        setAdminProfile(null);
        setCheckingAdmin(false);
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setCheckingAdmin(true);
      const profile = await verifyAdminDoc(cred.user);
      setAdminProfile(profile);
      setCheckingAdmin(false);
    } catch (err) {
      const message = getFriendlyFirebaseError(err);
      setError(message);
      throw new Error(message);
    }
  }, []);

  const logOut = useCallback(async () => {
    setError(null);
    await signOut(auth);
    setAdminProfile(null);
  }, []);

  const refreshAdminCheck = useCallback(async () => {
    if (!auth.currentUser) return;
    setCheckingAdmin(true);
    const profile = await verifyAdminDoc(auth.currentUser);
    setAdminProfile(profile);
    setCheckingAdmin(false);
  }, []);

  return {
    user,
    adminProfile,
    isAdmin: Boolean(adminProfile),
    authReady,
    checkingAdmin,
    error,
    signIn,
    logOut,
    refreshAdminCheck,
  };
}
