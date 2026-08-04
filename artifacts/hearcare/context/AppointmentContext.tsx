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

const STORAGE_KEY = '@hearcare_appointments';

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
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
    const raw = await AsyncStorage.getItem(`${STORAGE_KEY}_${user.id}`);
    if (raw) {
      setAppointments(JSON.parse(raw));
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadAppointments();
  }, [user?.id]);

  const persist = async (list: Appointment[]) => {
    if (!user) return;
    await AsyncStorage.setItem(`${STORAGE_KEY}_${user.id}`, JSON.stringify(list));
    setAppointments(list);
  };

  const addAppointment = async (
    data: Omit<Appointment, 'id' | 'patientId' | 'createdAt'>,
  ): Promise<Appointment> => {
    const appt: Appointment = {
      ...data,
      id: generateId(),
      patientId: user?.patient.id ?? '',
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
