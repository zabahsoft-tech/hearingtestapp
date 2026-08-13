import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Hospital, HospitalUser, UserRole } from '@/types/models';
import { apiRequest, isNetworkError } from '@/utils/api';
import { enqueue } from '@/utils/syncQueue';
import { useAuth } from '@/context/AuthContext';

// ──────────────────────────────────────────
// Storage keys (local cache)
// ──────────────────────────────────────────
const HOSPITALS_CACHE_KEY = '@hearcare_hospitals_cache';
const USERS_CACHE_KEY = '@hearcare_users_cache';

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
  updateHospitalUser: (
    id: string,
    patch: Partial<Omit<HospitalUser, 'id' | 'createdAt' | 'passwordHash'>>,
  ) => Promise<void>;
  /** Returns the 6-digit reset code (demo) */
  triggerPasswordReset: (userId: string) => Promise<string>;
  /** Sets a temporary password and flags requiresPasswordChange */
  setTempPassword: (userId: string, tempPassword: string) => Promise<void>;

  refresh: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

// ──────────────────────────────────────────
// Cache helpers
// ──────────────────────────────────────────
async function loadCachedHospitals(): Promise<Hospital[]> {
  const raw = await AsyncStorage.getItem(HOSPITALS_CACHE_KEY);
  return raw ? JSON.parse(raw) : [];
}
async function cacheHospitals(list: Hospital[]): Promise<void> {
  await AsyncStorage.setItem(HOSPITALS_CACHE_KEY, JSON.stringify(list));
}
async function loadCachedUsers(): Promise<HospitalUser[]> {
  const raw = await AsyncStorage.getItem(USERS_CACHE_KEY);
  return raw ? JSON.parse(raw) : [];
}
async function cacheUsers(list: HospitalUser[]): Promise<void> {
  await AsyncStorage.setItem(USERS_CACHE_KEY, JSON.stringify(list));
}

// ──────────────────────────────────────────
// Provider
// ──────────────────────────────────────────
export function AdminProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [hospitalUsers, setHospitalUsers] = useState<HospitalUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadAll = async () => {
    setIsLoading(true);
    try {
      // Try server first
      const [serverHospitals, serverUsers] = await Promise.all([
        apiRequest<Hospital[]>('/admin/hospitals'),
        apiRequest<HospitalUser[]>('/admin/users'),
      ]);
      setHospitals(serverHospitals);
      setHospitalUsers(serverUsers);
      await cacheHospitals(serverHospitals);
      await cacheUsers(serverUsers);
    } catch (err) {
      // Offline or error — fall back to cache
      const [ch, cu] = await Promise.all([loadCachedHospitals(), loadCachedUsers()]);
      setHospitals(ch);
      setHospitalUsers(cu);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // ── Hospitals ────────────────────────────────────────────────────────────
  const createHospital = async (data: Omit<Hospital, 'id' | 'createdAt'>): Promise<Hospital> => {
    const now = new Date().toISOString();
    const id = generateId();
    const optimistic: Hospital = { ...data, id, createdAt: now };

    // Update local state + cache immediately
    const updated = [optimistic, ...hospitals];
    setHospitals(updated);
    await cacheHospitals(updated);

    try {
      // Server accepts the client ID (idempotent upsert) — sync local record with server response.
      const serverHospital = await apiRequest<Hospital>('/admin/hospitals', {
        method: 'POST',
        body: JSON.stringify({ ...data, id }),
      });
      const reconciled = updated.map((h) => (h.id === id ? serverHospital : h));
      setHospitals(reconciled);
      await cacheHospitals(reconciled);
      return serverHospital;
    } catch (err) {
      if (isNetworkError(err)) {
        await enqueue(user?.id ?? '', { type: 'create_hospital', payload: { ...data, id } });
        return optimistic;
      }
      // Permanent server error: revert optimistic state
      setHospitals(hospitals);
      await cacheHospitals(hospitals);
      throw err;
    }
  };

  const updateHospital = async (
    id: string,
    patch: Partial<Omit<Hospital, 'id' | 'createdAt'>>,
  ) => {
    const original = hospitals;
    const updated = hospitals.map((h) => (h.id === id ? { ...h, ...patch } : h));
    setHospitals(updated);
    await cacheHospitals(updated);

    try {
      await apiRequest(`/admin/hospitals/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    } catch (err) {
      if (isNetworkError(err)) {
        await enqueue(user?.id ?? '', { type: 'update_hospital', payload: { id, patch } });
      } else {
        // Permanent server error: revert optimistic state
        setHospitals(original);
        await cacheHospitals(original);
        throw err;
      }
    }
  };

  // ── Users ────────────────────────────────────────────────────────────────
  const createHospitalUser = async (data: CreateUserData): Promise<HospitalUser> => {
    const existing = hospitalUsers.find(
      (u) => u.email.toLowerCase() === data.email.toLowerCase(),
    );
    if (existing) throw new Error('A user with this email already exists.');

    const now = new Date().toISOString();
    const optimisticId = generateId();
    const optimistic: HospitalUser = {
      id: optimisticId,
      email: data.email.trim().toLowerCase(),
      name: data.name.trim(),
      role: data.role,
      hospitalId: data.hospitalId,
      isActive: true,
      createdAt: now,
      passwordHash: '', // not stored locally
      requiresPasswordChange: true,
    };

    const updated = [optimistic, ...hospitalUsers];
    setHospitalUsers(updated);
    await cacheUsers(updated);

    try {
      // Send the client-generated ID so server stores the same ID (idempotent create).
      const serverUser = await apiRequest<HospitalUser>('/admin/users', {
        method: 'POST',
        body: JSON.stringify({ ...data, id: optimisticId }),
      });
      // Replace the optimistic record with the authoritative server record.
      const reconciled = updated.map((u) =>
        u.id === optimisticId ? { ...serverUser, passwordHash: '' } : u,
      );
      setHospitalUsers(reconciled);
      await cacheUsers(reconciled);
      return { ...serverUser, passwordHash: '' };
    } catch (err) {
      // User creation requires online — bcrypt hashing happens server-side and
      // plaintext passwords must never be stored in the local sync queue.
      // Revert the optimistic record and surface the error.
      const reverted = hospitalUsers.filter((u) => u.id !== optimisticId);
      setHospitalUsers(reverted);
      await cacheUsers(reverted);
      if (isNetworkError(err)) {
        throw new Error('Creating staff accounts requires an internet connection. Please connect and try again.');
      }
      throw err;
    }
  };

  const updateHospitalUser = async (
    id: string,
    patch: Partial<Omit<HospitalUser, 'id' | 'createdAt' | 'passwordHash'>>,
  ) => {
    const original = hospitalUsers;
    const updated = hospitalUsers.map((u) => (u.id === id ? { ...u, ...patch } : u));
    setHospitalUsers(updated);
    await cacheUsers(updated);

    try {
      await apiRequest(`/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    } catch (err) {
      if (isNetworkError(err)) {
        await enqueue(user?.id ?? '', { type: 'update_user', payload: { id, patch } });
      } else {
        // Permanent server error: revert optimistic state
        setHospitalUsers(original);
        await cacheUsers(original);
        throw err;
      }
    }
  };

  const triggerPasswordReset = async (userId: string): Promise<string> => {
    // Requires online — the server generates and persists the token.
    // A locally-generated token would be unusable (never stored on server).
    try {
      const result = await apiRequest<{ code: string }>(
        `/admin/users/${userId}/reset-password`,
        { method: 'POST' },
      );
      return result.code;
    } catch (err) {
      if (isNetworkError(err)) {
        throw new Error('Generating a password reset token requires an internet connection. Please connect and try again.');
      }
      throw err;
    }
  };

  const setTempPassword = async (userId: string, tempPassword: string) => {
    if (!tempPassword || tempPassword.length < 8) {
      throw new Error('Temporary password must be at least 8 characters.');
    }
    await apiRequest(`/admin/users/${userId}/temp-password`, {
      method: 'POST',
      body: JSON.stringify({ password: tempPassword }),
    });
    const updated = hospitalUsers.map((u) =>
      u.id === userId ? { ...u, requiresPasswordChange: true } : u,
    );
    setHospitalUsers(updated);
    await cacheUsers(updated);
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
