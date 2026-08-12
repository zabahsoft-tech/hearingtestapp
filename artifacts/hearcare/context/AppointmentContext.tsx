import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Appointment } from '@/types/models';
import { useAuth } from './AuthContext';

interface AppointmentContextValue {
  appointments: Appointment[];
  isLoading: boolean;
  addAppointment: (appt: Omit<Appointment, 'id' | 'patientId' | 'createdAt'>) => Promise<Appointment>;
  cancelAppointment: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const AppointmentContext = createContext<AppointmentContextValue | null>(null);

const BASE_KEY = '@hearcare_appointments';

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

/**
 * Returns the AsyncStorage key for this user's appointments.
 * - Hospital staff (has hospitalId): scoped to the hospital so all staff share the list.
 * - Patient / legacy users: scoped to their own user ID (existing behaviour).
 */
function storageKey(userId: string, hospitalId?: string | null): string {
  if (hospitalId) return `${BASE_KEY}_hospital_${hospitalId}`;
  return `${BASE_KEY}_${userId}`;
}

export function AppointmentProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadAppointments = async () => {
    if (!user) {
      setAppointments([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const key = storageKey(user.id, user.hospitalId);
      const raw = await AsyncStorage.getItem(key);
      setAppointments(raw ? JSON.parse(raw) : []);
    } catch {
      setAppointments([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, [user?.id, user?.hospitalId]);

  const persist = async (list: Appointment[]) => {
    if (!user) return;
    const key = storageKey(user.id, user.hospitalId);
    await AsyncStorage.setItem(key, JSON.stringify(list));
    setAppointments(list);
  };

  const addAppointment = async (
    data: Omit<Appointment, 'id' | 'patientId' | 'createdAt'>,
  ): Promise<Appointment> => {
    const appt: Appointment = {
      ...data,
      id: generateId(),
      patientId: user?.patient?.id ?? user?.id ?? '',
      hospitalId: user?.hospitalId ?? undefined,
      createdAt: new Date().toISOString(),
    };
    const updated = [appt, ...appointments];
    await persist(updated);
    return appt;
  };

  const cancelAppointment = async (id: string) => {
    const updated = appointments.map((a) =>
      a.id === id ? { ...a, status: 'cancelled' as const } : a,
    );
    await persist(updated);
  };

  return (
    <AppointmentContext.Provider
      value={{ appointments, isLoading, addAppointment, cancelAppointment, refresh: loadAppointments }}
    >
      {children}
    </AppointmentContext.Provider>
  );
}

export function useAppointments() {
  const ctx = useContext(AppointmentContext);
  if (!ctx) throw new Error('useAppointments must be used inside AppointmentProvider');
  return ctx;
}
