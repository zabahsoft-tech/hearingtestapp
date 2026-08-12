import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Hospital, HospitalUser, UserRole, PasswordResetToken } from '@/types/models';
import { encodePassword, loadHospitalUsers, saveHospitalUsers } from './AuthContext';

// ──────────────────────────────────────────
// Storage keys
// ──────────────────────────────────────────
const HOSPITALS_KEY = '@hearcare_hospitals';
const TOKENS_KEY = '@hearcare_reset_tokens';

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}
function generate6DigitToken(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ──────────────────────────────────────────
// Context interface
// ──────────────────────────────────────────
export interface CreateUserData {
  email: string;
  name: string;
  role: UserRole;
  hospitalId: string | null;
  password: string;
}

interface AdminContextValue {
  hospitals: Hospital[];
  hospitalUsers: HospitalUser[];
  isLoading: boolean;

  // Hospital CRUD
  createHospital: (data: Omit<Hospital, 'id' | 'createdAt'>) => Promise<Hospital>;
  updateHospital: (id: string, patch: Partial<Omit<Hospital, 'id' | 'createdAt'>>) => Promise<void>;

  // User management
  createHospitalUser: (data: CreateUserData) => Promise<HospitalUser>;
  updateHospitalUser: (id: string, patch: Partial<Omit<HospitalUser, 'id' | 'createdAt' | 'passwordHash'>>) => Promise<void>;
  /** Returns the 6-digit reset code (demo) */
  triggerPasswordReset: (userId: string) => Promise<string>;
  /** Sets a temporary password and flags requiresPasswordChange */
  setTempPassword: (userId: string, tempPassword: string) => Promise<void>;

  refresh: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

// ──────────────────────────────────────────
// Provider
// ──────────────────────────────────────────
export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [hospitalUsers, setHospitalUsers] = useState<HospitalUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadAll = async () => {
    setIsLoading(true);
    try {
      const [rawHospitals, users] = await Promise.all([
        AsyncStorage.getItem(HOSPITALS_KEY),
        loadHospitalUsers(),
      ]);
      setHospitals(rawHospitals ? JSON.parse(rawHospitals) : []);
      setHospitalUsers(users);
    } catch {
      // leave existing state on error
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // ── Hospitals ─────────────────────────────────────────────────────────────
  const persistHospitals = async (list: Hospital[]) => {
    await AsyncStorage.setItem(HOSPITALS_KEY, JSON.stringify(list));
    setHospitals(list);
  };

  const createHospital = async (data: Omit<Hospital, 'id' | 'createdAt'>): Promise<Hospital> => {
    const hospital: Hospital = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    await persistHospitals([hospital, ...hospitals]);
    return hospital;
  };

  const updateHospital = async (
    id: string,
    patch: Partial<Omit<Hospital, 'id' | 'createdAt'>>,
  ) => {
    const updated = hospitals.map((h) => (h.id === id ? { ...h, ...patch } : h));
    await persistHospitals(updated);
  };

  // ── Users ─────────────────────────────────────────────────────────────────
  const refreshUsers = async (users: HospitalUser[]) => {
    await saveHospitalUsers(users);
    setHospitalUsers(users);
  };

  const createHospitalUser = async (data: CreateUserData): Promise<HospitalUser> => {
    const existing = hospitalUsers.find(
      (u) => u.email.toLowerCase() === data.email.toLowerCase(),
    );
    if (existing) throw new Error('A user with this email already exists.');

    const newUser: HospitalUser = {
      id: generateId(),
      email: data.email.trim().toLowerCase(),
      name: data.name.trim(),
      role: data.role,
      hospitalId: data.hospitalId,
      isActive: true,
      createdAt: new Date().toISOString(),
      passwordHash: encodePassword(data.password),
      requiresPasswordChange: true, // Force change on first login
    };
    await refreshUsers([newUser, ...hospitalUsers]);
    return newUser;
  };

  const updateHospitalUser = async (
    id: string,
    patch: Partial<Omit<HospitalUser, 'id' | 'createdAt' | 'passwordHash'>>,
  ) => {
    const updated = hospitalUsers.map((u) => (u.id === id ? { ...u, ...patch } : u));
    await refreshUsers(updated);
  };

  const triggerPasswordReset = async (userId: string): Promise<string> => {
    const target = hospitalUsers.find((u) => u.id === userId);
    if (!target) throw new Error('User not found.');
    if (!target.isActive) throw new Error('Cannot reset password for a deactivated account.');

    const token = generate6DigitToken();
    const entry: PasswordResetToken = {
      token,
      userId: target.id,
      userEmail: target.email,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      used: false,
    };

    const rawTokens = await AsyncStorage.getItem(TOKENS_KEY);
    const tokens: PasswordResetToken[] = rawTokens ? JSON.parse(rawTokens) : [];
    const cleaned = tokens.filter((t) => t.userId !== userId || t.used);
    await AsyncStorage.setItem(TOKENS_KEY, JSON.stringify([entry, ...cleaned]));

    return token;
  };

  const setTempPassword = async (userId: string, tempPassword: string) => {
    if (!tempPassword || tempPassword.length < 8) {
      throw new Error('Temporary password must be at least 8 characters.');
    }
    const updated = hospitalUsers.map((u) =>
      u.id === userId
        ? { ...u, passwordHash: encodePassword(tempPassword), requiresPasswordChange: true }
        : u,
    );
    await refreshUsers(updated);
  };

  return (
    <AdminContext.Provider
      value={{
        hospitals,
        hospitalUsers,
        isLoading,
        createHospital,
        updateHospital,
        createHospitalUser,
        updateHospitalUser,
        triggerPasswordReset,
        setTempPassword,
        refresh: loadAll,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
