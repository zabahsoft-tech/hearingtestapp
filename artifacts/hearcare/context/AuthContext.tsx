import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AuthUser,
  RegisterData,
  SignInCredentials,
  Patient,
  HospitalUser,
  PasswordResetToken,
} from '@/types/models';

// ──────────────────────────────────────────
// Storage keys
// ──────────────────────────────────────────
const SESSION_KEY = '@hearcare_user';
const USERS_KEY = '@hearcare_hospital_users';
const TOKENS_KEY = '@hearcare_reset_tokens';

// ──────────────────────────────────────────
// Password helpers (mock — replace with bcrypt in production)
// ──────────────────────────────────────────
function encodePassword(password: string): string {
  return btoa(encodeURIComponent(password + ':hc_salt_v1'));
}
function checkPassword(password: string, hash: string): boolean {
  return encodePassword(password) === hash;
}

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

function generate6DigitToken(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ──────────────────────────────────────────
// Seed: Super Admin account
// ──────────────────────────────────────────
const SUPER_ADMIN_SEED: HospitalUser = {
  id: 'superadmin',
  email: 'superadmin@hearcare.com',
  name: 'Super Admin',
  role: 'super_admin',
  hospitalId: null,
  isActive: true,
  createdAt: '2024-01-01T00:00:00.000Z',
  passwordHash: encodePassword('HearCare@Admin1'),
};

async function seedSuperAdmin(): Promise<void> {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  const users: HospitalUser[] = raw ? JSON.parse(raw) : [];
  const exists = users.some((u) => u.id === 'superadmin');
  if (!exists) {
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify([SUPER_ADMIN_SEED, ...users]));
  }
}

async function loadHospitalUsers(): Promise<HospitalUser[]> {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  return raw ? JSON.parse(raw) : [];
}

async function saveHospitalUsers(users: HospitalUser[]): Promise<void> {
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
}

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
  /** Returns the 6-digit reset code (shown on-screen in demo; would be emailed in production) */
  requestPasswordReset: (email: string) => Promise<string>;
  /** Validates the 6-digit code and sets the new password */
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  /** Change own password (requires current password) */
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ──────────────────────────────────────────
// Provider
// ──────────────────────────────────────────
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      await seedSuperAdmin();
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      if (raw) {
        try {
          const parsed: AuthUser = JSON.parse(raw);
          // Back-fill role on legacy records
          if (!parsed.role) parsed.role = 'patient';
          setUser(parsed);
        } catch {
          // ignore corrupt session
        }
      }
      setIsLoading(false);
    })();
  }, []);

  const persistSession = async (u: AuthUser | null) => {
    if (u) {
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(u));
    } else {
      await AsyncStorage.removeItem(SESSION_KEY);
    }
    setUser(u);
  };

  // ── Sign in ──────────────────────────────────────────────────────────────
  const signIn = async ({ email, password }: SignInCredentials) => {
    if (!email || !password) throw new Error('Email and password are required.');

    // 1. Check the hospital-user registry first
    const users = await loadHospitalUsers();
    const hospitalUser = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (hospitalUser) {
      if (!hospitalUser.isActive) {
        throw new Error('This account has been deactivated. Contact your administrator.');
      }
      if (!checkPassword(password, hospitalUser.passwordHash)) {
        throw new Error('Incorrect password. Please try again.');
      }
      const sessionUser: AuthUser = {
        id: hospitalUser.id,
        email: hospitalUser.email,
        role: hospitalUser.role,
        name: hospitalUser.name,
        hospitalId: hospitalUser.hospitalId,
        requiresPasswordChange: hospitalUser.requiresPasswordChange,
      };
      await persistSession(sessionUser);
      return;
    }

    // 2. Legacy patient sign-in (any email + any password works for demo)
    const legacyKey = `@hearcare_patient_${email.toLowerCase()}`;
    const legacyRaw = await AsyncStorage.getItem(legacyKey);
    if (legacyRaw) {
      const stored: AuthUser = JSON.parse(legacyRaw);
      stored.role = stored.role ?? 'patient';
      await persistSession(stored);
      return;
    }

    // 3. Auto-create demo patient account
    const now = new Date().toISOString();
    const id = generateId();
    const newUser: AuthUser = {
      id,
      email,
      role: 'patient',
      name: 'Demo Patient',
      patient: {
        id: generateId(),
        firstName: 'Demo',
        lastName: 'Patient',
        email,
        phone: '',
        dateOfBirth: '1990-01-01',
        gender: 'prefer-not-to-say',
        createdAt: now,
      },
    };
    await AsyncStorage.setItem(legacyKey, JSON.stringify(newUser));
    await persistSession(newUser);
  };

  // ── Register ─────────────────────────────────────────────────────────────
  const register = async (data: RegisterData) => {
    const now = new Date().toISOString();
    const id = generateId();
    const newUser: AuthUser = {
      id,
      email: data.email,
      role: 'patient',
      name: `${data.firstName} ${data.lastName}`,
      patient: {
        id: generateId(),
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        createdAt: now,
      },
    };
    const legacyKey = `@hearcare_patient_${data.email.toLowerCase()}`;
    await AsyncStorage.setItem(legacyKey, JSON.stringify(newUser));
    await persistSession(newUser);
  };

  // ── Sign out ─────────────────────────────────────────────────────────────
  const signOut = async () => {
    await persistSession(null);
  };

  // ── Update patient profile ────────────────────────────────────────────────
  const updatePatient = async (patch: Partial<Patient>) => {
    if (!user || !user.patient) return;
    const updated: AuthUser = { ...user, patient: { ...user.patient, ...patch } };
    const legacyKey = `@hearcare_patient_${user.email.toLowerCase()}`;
    await AsyncStorage.setItem(legacyKey, JSON.stringify(updated));
    await persistSession(updated);
  };

  // ── Forgot password ───────────────────────────────────────────────────────
  const requestPasswordReset = async (email: string): Promise<string> => {
    const users = await loadHospitalUsers();
    const target = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!target) {
      // Don't reveal whether email exists — still "succeed" for security
      // But we need to return something for the demo; return a fake token
      return '000000';
    }
    if (!target.isActive) {
      throw new Error('This account has been deactivated.');
    }

    const token = generate6DigitToken();
    const entry: PasswordResetToken = {
      token,
      userId: target.id,
      userEmail: target.email,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(), // 15 minutes
      used: false,
    };

    const rawTokens = await AsyncStorage.getItem(TOKENS_KEY);
    const tokens: PasswordResetToken[] = rawTokens ? JSON.parse(rawTokens) : [];
    // Invalidate any existing tokens for this user
    const cleaned = tokens.filter((t) => t.userId !== target.id || t.used);
    await AsyncStorage.setItem(TOKENS_KEY, JSON.stringify([entry, ...cleaned]));

    return token; // In production: email this; in demo: display on screen
  };

  const resetPassword = async (token: string, newPassword: string) => {
    if (!token || token.length !== 6) throw new Error('Invalid reset code.');
    if (!newPassword || newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }

    const rawTokens = await AsyncStorage.getItem(TOKENS_KEY);
    const tokens: PasswordResetToken[] = rawTokens ? JSON.parse(rawTokens) : [];
    const entry = tokens.find((t) => t.token === token && !t.used);

    if (!entry) throw new Error('Invalid or already-used reset code.');
    if (new Date(entry.expiresAt) < new Date()) {
      throw new Error('This reset code has expired. Please request a new one.');
    }

    // Update the user's password
    const users = await loadHospitalUsers();
    const updated = users.map((u) =>
      u.id === entry.userId
        ? { ...u, passwordHash: encodePassword(newPassword), requiresPasswordChange: false }
        : u,
    );
    await saveHospitalUsers(updated);

    // Mark token as used
    const markedTokens = tokens.map((t) => (t.token === token ? { ...t, used: true } : t));
    await AsyncStorage.setItem(TOKENS_KEY, JSON.stringify(markedTokens));

    // If this user is currently signed in, update session
    if (user && user.id === entry.userId) {
      await persistSession({ ...user, requiresPasswordChange: false });
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!user) throw new Error('Not signed in.');
    if (!newPassword || newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters.');
    }

    const users = await loadHospitalUsers();
    const hospitalUser = users.find((u) => u.id === user.id);
    if (!hospitalUser) throw new Error('Account not found in registry.');
    if (!checkPassword(currentPassword, hospitalUser.passwordHash)) {
      throw new Error('Current password is incorrect.');
    }

    const updated = users.map((u) =>
      u.id === user.id
        ? { ...u, passwordHash: encodePassword(newPassword), requiresPasswordChange: false }
        : u,
    );
    await saveHospitalUsers(updated);
    await persistSession({ ...user, requiresPasswordChange: false });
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

// Helpers exported for AdminContext
export { encodePassword, loadHospitalUsers, saveHospitalUsers };
