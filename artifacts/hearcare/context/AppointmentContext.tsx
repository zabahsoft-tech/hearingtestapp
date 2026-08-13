import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Appointment } from '@/types/models';
import { useAuth } from './AuthContext';
import { apiRequest, isNetworkError, ApiError } from '@/utils/api';
import { enqueue } from '@/utils/syncQueue';
import { drainSyncQueue } from '@/utils/drainSyncQueue';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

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

function storageKey(userId: string, hospitalId?: string | null): string {
  if (hospitalId) return `${BASE_KEY}_hospital_${hospitalId}`;
  return `${BASE_KEY}_${userId}`;
}

export function AppointmentProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const prevOnline = useRef(false);
  // Tracks the last userId for which we ran a drain, so we re-drain when the
  // user appears (cold start while online) as well as on offline→online.
  const lastDrainedUser = useRef<string | null>(null);

  const persist = async (list: Appointment[]) => {
    if (!user) return;
    const key = storageKey(user.id, user.hospitalId);
    await AsyncStorage.setItem(key, JSON.stringify(list));
    setAppointments(list);
  };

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
      const local: Appointment[] = raw ? JSON.parse(raw) : [];
      setAppointments(local);

      // Attempt server fetch to pick up any changes from other devices
      try {
        const serverData = await apiRequest<Appointment[]>('/data/appointments');
        // Merge: server is authoritative; preserve local-only items (pending offline ops)
        const serverIds = new Set(serverData.map((a) => a.id));
        const localOnly = local.filter((a) => !serverIds.has(a.id));
        const merged = [...serverData, ...localOnly].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setAppointments(merged);
        await AsyncStorage.setItem(key, JSON.stringify(merged));
      } catch {
        // Offline or error — use local data
      }
    } catch {
      setAppointments([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, [user?.id, user?.hospitalId]);

  // Drain sync queue then refresh on:
  //   (a) offline→online transition (standard reconnect), OR
  //   (b) user appears while already online (cold-start with cached session).
  // This ensures phantom records from permanently-rejected ops are cleaned up
  // in both the reconnect path and the session-restore path.
  useEffect(() => {
    const justCameOnline = isOnline && !prevOnline.current;
    const userAppearedOnline = isOnline && !!user && lastDrainedUser.current !== user.id;

    if ((justCameOnline || userAppearedOnline) && user) {
      const userId = user.id;
      lastDrainedUser.current = userId;
      const key = storageKey(userId, user.hospitalId);
      drainSyncQueue(userId).then(async ({ failedOps }) => {
        if (failedOps.length > 0) {
          // Collect IDs that need local cleanup:
          // - add_appointment failures: phantom records to remove entirely
          // - cancel_appointment failures: optimistic "cancelled" must be removed
          //   so loadAppointments() can restore the server's authoritative status
          const removeIds = new Set(
            failedOps.flatMap((op) => {
              if (op.type === 'add_appointment') return [op.payload.id];
              if (op.type === 'cancel_appointment') return [op.payload.id];
              return [];
            }),
          );
          if (removeIds.size > 0) {
            const raw = await AsyncStorage.getItem(key);
            const local: Appointment[] = raw ? JSON.parse(raw) : [];
            await AsyncStorage.setItem(
              key,
              JSON.stringify(local.filter((a) => !removeIds.has(a.id))),
            );
          }
        }
      }).finally(loadAppointments);
    }
    prevOnline.current = isOnline;
  }, [isOnline, user?.id]);

  const addAppointment = async (
    data: Omit<Appointment, 'id' | 'patientId' | 'createdAt'>,
  ): Promise<Appointment> => {
    const appt: Appointment = {
      ...data,
      id: generateId(),
      patientId: user?.patient?.id ?? user?.id ?? '',
      // hospitalId is taken from data (threaded through booking flow for patients,
      // or from user.hospitalId for staff set by the server)
      createdAt: new Date().toISOString(),
    };
    const updated = [appt, ...appointments];
    await persist(updated);

    try {
      await apiRequest('/data/appointments', {
        method: 'POST',
        body: JSON.stringify(appt),
      });
    } catch (err) {
      const isTransient =
        isNetworkError(err) ||
        (err instanceof ApiError && (err.status >= 500 || err.status === 429));
      if (isTransient) {
        // Offline or transient server failure: enqueue for retry; keep optimistic local record
        await enqueue(user?.id ?? '', { type: 'add_appointment', payload: appt });
      } else {
        // Permanent 4xx client error: revert local write and surface error
        await persist(appointments);
        throw err;
      }
    }

    return appt;
  };

  const cancelAppointment = async (id: string) => {
    const original = appointments;
    const updated = appointments.map((a) =>
      a.id === id ? { ...a, status: 'cancelled' as const } : a,
    );
    await persist(updated);

    try {
      await apiRequest(`/data/appointments/${id}/cancel`, { method: 'PATCH' });
    } catch (err) {
      const isTransient =
        isNetworkError(err) ||
        (err instanceof ApiError && (err.status >= 500 || err.status === 429));
      if (isTransient) {
        // Transient failure: enqueue for retry; keep optimistic cancellation
        await enqueue(user?.id ?? '', { type: 'cancel_appointment', payload: { id } });
      } else {
        // Permanent 4xx client error: revert optimistic cancellation
        await persist(original);
        throw err;
      }
    }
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
