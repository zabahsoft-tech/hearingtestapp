import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthUser, RegisterData, SignInCredentials, Patient } from '@/types/models';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (credentials: SignInCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  signOut: () => Promise<void>;
  updatePatient: (patch: Partial<Patient>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = '@hearcare_user';

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setUser(JSON.parse(raw));
        } catch {
          // ignore corrupt data
        }
      }
      setIsLoading(false);
    });
  }, []);

  const persist = async (u: AuthUser | null) => {
    if (u) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    } else {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
    setUser(u);
  };

  // Mock sign-in — replace with Supabase auth call later
  const signIn = async ({ email, password }: SignInCredentials) => {
    if (!email || !password) throw new Error('Email and password are required.');
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored: AuthUser = JSON.parse(raw);
      if (stored.email.toLowerCase() === email.toLowerCase()) {
        await persist(stored);
        return;
      }
    }
    // Auto-create demo account on first sign-in
    const now = new Date().toISOString();
    const newUser: AuthUser = {
      id: generateId(),
      email,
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
    await persist(newUser);
  };

  // Mock register — replace with Supabase later
  const register = async (data: RegisterData) => {
    const now = new Date().toISOString();
    const newUser: AuthUser = {
      id: generateId(),
      email: data.email,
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
    await persist(newUser);
  };

  const signOut = async () => {
    await persist(null);
  };

  const updatePatient = async (patch: Partial<Patient>) => {
    if (!user) return;
    const updated: AuthUser = { ...user, patient: { ...user.patient, ...patch } };
    await persist(updated);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, register, signOut, updatePatient }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
