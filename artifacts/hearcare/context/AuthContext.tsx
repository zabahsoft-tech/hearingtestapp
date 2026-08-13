import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthUser, Patient, RegisterData, SignInCredentials } from '@/types/models';
import {
  apiRequest,
  getStoredToken,
  isNetworkError,
  setStoredToken,
} from '@/utils/api';
import { enqueue, clearUserQueue } from '@/utils/syncQueue';
import { drainSyncQueue } from '@/utils/drainSyncQueue';

// ──────────────────────────────────────────
// Storage keys
// ──────────────────────────────────────────
const SESSION_KEY = '@hearcare_user';

// ──────────────────────────────────────────
// Context interface
// ──────────────────────────────────────────
interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (credentials: SignInCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  signOut: () => Promise<void>;
  updatePatient: (patch: Partial<Patient>) => Promise<void>;
  /** Triggers a password reset. Code is delivered out-of-band (email in production, server log in demo). */
  requestPasswordReset: (email: string) => Promise<void>;
  /** Validates the reset token and sets the new password */
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  /** Change own password (requires current password) */
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ──────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────
async function persistSession(u: AuthUser | null): Promise<void> {
  if (u) {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(u));
  } else {
    await AsyncStorage.removeItem(SESSION_KEY);
  }
}

async function loadCachedSession(): Promise<AuthUser | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: AuthUser = JSON.parse(raw);
    if (!parsed.role) parsed.role = 'patient';
    return parsed;
  } catch {
    return null;
  }
}

// ──────────────────────────────────────────
// Provider
// ──────────────────────────────────────────
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const syncingRef = useRef(false);

  // ── Session restore on mount ───────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const cached = await loadCachedSession();
        if (!cached) {
          setIsLoading(false);
          return;
        }

        // Restore cached session immediately so the UI doesn't flash
        setUser(cached);

        // If online, validate the token silently and refresh the profile
        const token = await getStoredToken();
        if (token) {
          try {
            // Drain any pending profile updates BEFORE calling /auth/me so the
            // server has the latest data before we overwrite the local cache.
            await drainSyncQueue(cached.id);

            const fresh = await apiRequest<{
              id: string;
              email: string;
              name: string;
              role: string;
              hospitalId: string | null;
              requiresPasswordChange: boolean;
            }>('/auth/me');

            const updated: AuthUser = {
              ...cached,
              ...fresh,
              role: fresh.role as AuthUser['role'],
              hospitalId: fresh.hospitalId ?? undefined,
              requiresPasswordChange: fresh.requiresPasswordChange,
            };
            setUser(updated);
            await persistSession(updated);
          } catch (err) {
            if (!isNetworkError(err)) {
              // Token is invalid or account deactivated — clear session
              await setStoredToken(null);
              await persistSession(null);
              setUser(null);
            }
            // Network error → trust the cached session (offline mode)
          }
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // ── Sign in ────────────────────────────────────────────────────────────────
  const signIn = async ({ email, password }: SignInCredentials) => {
    if (!email || !password) throw new Error('Email and password are required.');

    try {
      const result = await apiRequest<{
        token: string;
        user: AuthUser;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      await setStoredToken(result.token);
      const sessionUser: AuthUser = {
        ...result.user,
        role: result.user.role as AuthUser['role'],
        hospitalId: result.user.hospitalId ?? undefined,
      };
      await persistSession(sessionUser);
      setUser(sessionUser);
    } catch (err) {
      // Sign-in always requires a network connection so that credentials are
      // verified server-side. "Stay signed in offline" is handled by the
      // session-restore on mount — not by accepting arbitrary offline input here.
      throw err;
    }
  };

  // ── Register ───────────────────────────────────────────────────────────────
  const register = async (data: RegisterData) => {
    const result = await apiRequest<{
      token: string;
      user: AuthUser;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    // ^ If offline this will throw a network error — registration requires internet

    await setStoredToken(result.token);
    const sessionUser: AuthUser = {
      ...result.user,
      role: result.user.role as AuthUser['role'],
      hospitalId: result.user.hospitalId ?? undefined,
    };
    await persistSession(sessionUser);
    setUser(sessionUser);
  };

  // ── Sign out ───────────────────────────────────────────────────────────────
  const signOut = async () => {
    // Fire-and-forget server logout (stateless JWT — token is already short-lived)
    apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    // Clear this user's pending sync ops so they cannot be replayed under a different account.
    if (user) await clearUserQueue(user.id);
    await setStoredToken(null);
    await persistSession(null);
    setUser(null);
  };

  // ── Update patient profile ─────────────────────────────────────────────────
  const updatePatient = async (patch: Partial<Patient>) => {
    if (!user || !user.patient) return;
    const optimistic: AuthUser = { ...user, patient: { ...user.patient, ...patch } };
    setUser(optimistic);
    await persistSession(optimistic);

    try {
      const result = await apiRequest<{ patient: Patient }>('/data/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      // Reconcile with authoritative server record
      const confirmed: AuthUser = { ...optimistic, patient: result.patient };
      setUser(confirmed);
      await persistSession(confirmed);
    } catch (err) {
      if (isNetworkError(err)) {
        // Offline: keep optimistic update cached and enqueue for later sync.
        // The drain runs before /auth/me on reconnect so the server gets the
        // patch before the authoritative profile is fetched.
        await enqueue(user.id, { type: 'update_patient_profile', payload: patch as Record<string, unknown> });
      } else {
        // Non-network error: revert optimistic update
        setUser(user);
        await persistSession(user);
        throw err;
      }
    }
  };

  // ── Forgot password ────────────────────────────────────────────────────────
  // NOTE: The API never returns the reset code in the response body (security).
  // In production, the code is emailed. In demo mode it is logged server-side only.
  const requestPasswordReset = async (email: string): Promise<void> => {
    await apiRequest<{ ok: boolean }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  };

  const resetPassword = async (token: string, newPassword: string) => {
    if (!token.trim()) throw new Error('Please paste the reset token.');
    if (!newPassword || newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }
    await apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
    if (user) {
      const updated: AuthUser = { ...user, requiresPasswordChange: false };
      await persistSession(updated);
      setUser(updated);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!user) throw new Error('Not signed in.');
    if (!newPassword || newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters.');
    }
    await apiRequest('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const updated: AuthUser = { ...user, requiresPasswordChange: false };
    await persistSession(updated);
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        signIn,
        register,
        signOut,
        updatePatient,
        requestPasswordReset,
        resetPassword,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
