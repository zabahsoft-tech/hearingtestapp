import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ScreeningSession, FrequencyResult, EarOutcome, OverallOutcome } from '@/types/models';
import { TEST_FREQUENCIES, SCREENING_DISCLAIMER } from '@/types/models';
import { useAuth } from './AuthContext';
import { apiRequest, isNetworkError, ApiError } from '@/utils/api';
import { enqueue } from '@/utils/syncQueue';
import { drainSyncQueue } from '@/utils/drainSyncQueue';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

interface ScreeningContextValue {
  sessions: ScreeningSession[];
  currentSession: Partial<ScreeningSession> | null;
  isLoading: boolean;
  startSession: () => void;
  recordResult: (result: FrequencyResult) => void;
  finalizeSession: () => Promise<ScreeningSession>;
  loadSessions: () => Promise<void>;
}

const ScreeningContext = createContext<ScreeningContextValue | null>(null);
const BASE_KEY = '@hearcare_screenings';

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

function storageKey(userId: string, hospitalId?: string | null): string {
  if (hospitalId) return `${BASE_KEY}_hospital_${hospitalId}`;
  return `${BASE_KEY}_${userId}`;
}

function computeEarOutcome(results: FrequencyResult[], ear: 'left' | 'right'): EarOutcome {
  const earResults = results.filter((r) => r.ear === ear);
  if (earResults.length === 0) return 'normal';

  const hasDbData = earResults.some((r) => r.thresholdDb !== undefined);

  if (hasDbData) {
    const dbs = earResults.map((r) => r.thresholdDb ?? (r.responded ? 15 : 65));
    const avgDb = dbs.reduce((s, v) => s + v, 0) / dbs.length;
    const highFreqDbs = earResults
      .filter((r) => r.frequency >= 2000)
      .map((r) => r.thresholdDb ?? (r.responded ? 15 : 65));
    const maxHighFreqDb = highFreqDbs.length > 0 ? Math.max(...highFreqDbs) : 0;
    if (maxHighFreqDb > 40 || avgDb > 40) return 'refer';
    if (avgDb > 25) return 'possible-loss';
    return 'normal';
  }

  const missedCount = earResults.filter((r) => !r.responded).length;
  const missedHighCount = earResults.filter(
    (r) => !r.responded && r.frequency >= 2000,
  ).length;
  if (missedHighCount >= 2) return 'refer';
  if (missedCount >= 2) return 'possible-loss';
  return 'normal';
}

export function ScreeningProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { isOnline } = useNetworkStatus();
  const [sessions, setSessions] = useState<ScreeningSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentSession, setCurrentSession] = useState<Partial<ScreeningSession> | null>(null);
  const [sessionStart, setSessionStart] = useState<number>(0);
  const prevOnline = useRef(false);
  const lastDrainedUser = useRef<string | null>(null);
  // For patient accounts, cache the first active hospital so screenings carry a real hospitalId.
  // Staff always use user.hospitalId; this only applies when user.hospitalId is null.
  const [patientHospitalId, setPatientHospitalId] = useState<string | null>(null);

  // Load the first active hospital for patient accounts so screenings carry a real hospitalId.
  // Reads AsyncStorage cache first (same key as the booking screen writes) so that
  // offline patients who have previously booked can still complete a screening.
  useEffect(() => {
    if (!user || user.hospitalId) return; // staff use their own hospitalId
    const HOSPITALS_CACHE_KEY = '@hearcare_hospitals_cache';
    let cancelled = false;
    (async () => {
      // 1. Load from booking-screen cache immediately.
      try {
        const raw = await AsyncStorage.getItem(HOSPITALS_CACHE_KEY);
        if (raw && !cancelled) {
          const cached: { id: string }[] = JSON.parse(raw);
          if (cached.length > 0) setPatientHospitalId(cached[0].id);
        }
      } catch { /* ignore */ }

      // 2. Refresh from network; update cache so booking screen also benefits.
      try {
        const list = await apiRequest<{ id: string }[]>('/data/hospitals');
        if (!cancelled && list.length > 0) {
          setPatientHospitalId(list[0].id);
          await AsyncStorage.setItem(HOSPITALS_CACHE_KEY, JSON.stringify(list));
        }
      } catch { /* offline — cached value from step 1 remains active */ }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const loadSessions = async () => {
    if (!user) {
      setSessions([]);
      return;
    }
    setIsLoading(true);
    try {
      const key = storageKey(user.id, user.hospitalId);
      const raw = await AsyncStorage.getItem(key);
      const local: ScreeningSession[] = raw ? JSON.parse(raw) : [];
      setSessions(local);

      // Sync with server
      try {
        const serverData = await apiRequest<ScreeningSession[]>('/data/screenings');
        const serverIds = new Set(serverData.map((s) => s.id));
        const localOnly = local.filter((s) => !serverIds.has(s.id));
        const merged = [...serverData, ...localOnly].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        );
        setSessions(merged);
        await AsyncStorage.setItem(key, JSON.stringify(merged));
      } catch {
        // Offline — use local
      }
    } catch {
      setSessions([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      setSessions([]); // clear on user switch
      loadSessions();
    } else {
      setSessions([]);
    }
  }, [user?.id]);

  // Drain sync queue then refresh on:
  //   (a) offline→online transition (standard reconnect), OR
  //   (b) user appears while already online (cold-start with cached session).
  useEffect(() => {
    const justCameOnline = isOnline && !prevOnline.current;
    const userAppearedOnline = isOnline && !!user && lastDrainedUser.current !== user.id;

    if ((justCameOnline || userAppearedOnline) && user) {
      const userId = user.id;
      lastDrainedUser.current = userId;
      const key = storageKey(userId, user.hospitalId);
      drainSyncQueue(userId).then(async ({ failedOps }) => {
        if (failedOps.length > 0) {
          const phantomIds = new Set(
            failedOps.flatMap((op) =>
              op.type === 'add_screening' ? [op.payload.id] : [],
            ),
          );
          if (phantomIds.size > 0) {
            const raw = await AsyncStorage.getItem(key);
            const local: ScreeningSession[] = raw ? JSON.parse(raw) : [];
            await AsyncStorage.setItem(
              key,
              JSON.stringify(local.filter((s) => !phantomIds.has(s.id))),
            );
          }
        }
      }).finally(loadSessions);
    }
    prevOnline.current = isOnline;
  }, [isOnline, user?.id]);

  const startSession = () => {
    // Use the staff's own hospitalId, or the patient-fetched hospitalId from /data/hospitals.
    const effectiveHospitalId = user?.hospitalId ?? patientHospitalId ?? undefined;
    setSessionStart(Date.now());
    setCurrentSession({
      id: generateId(),
      patientId: user?.patient?.id ?? user?.id ?? '',
      date: new Date().toISOString(),
      results: [],
      deviceType: 'standard-headphone',
      hospitalId: effectiveHospitalId,
    });
  };

  const recordResult = (result: FrequencyResult) => {
    setCurrentSession((prev) => {
      if (!prev) return prev;
      return { ...prev, results: [...(prev.results ?? []), result] };
    });
  };

  const finalizeSession = async (): Promise<ScreeningSession> => {
    if (!currentSession || !user) throw new Error('No active session');
    const results = currentSession.results ?? [];
    const leftEarOutcome = computeEarOutcome(results, 'left');
    const rightEarOutcome = computeEarOutcome(results, 'right');
    const overallRecommendation: OverallOutcome =
      leftEarOutcome !== 'normal' || rightEarOutcome !== 'normal'
        ? 'recommend-appointment'
        : 'normal';

    // Preserve the hospitalId assigned at startSession (which accounts for patient
    // accounts fetching the hospital from /data/hospitals). Falling back to
    // user.hospitalId here would be null for patients and cause a 400.
    const effectiveHospitalId = currentSession.hospitalId ?? user.hospitalId ?? undefined;

    // Patient screenings require a hospital association so staff can see them.
    // Block finalization if no hospital is available yet (e.g., still offline at start).
    if (user.role === 'patient' && !effectiveHospitalId) {
      throw new Error('No active hospital found. Please connect to the internet and try again.');
    }

    const session: ScreeningSession = {
      id: currentSession.id ?? generateId(),
      patientId: user.patient?.id ?? user.id,
      date: currentSession.date ?? new Date().toISOString(),
      durationSeconds: Math.round((Date.now() - sessionStart) / 1000),
      results,
      leftEarOutcome,
      rightEarOutcome,
      overallRecommendation,
      deviceType: 'standard-headphone',
      disclaimer: SCREENING_DISCLAIMER,
      hospitalId: effectiveHospitalId,
    };

    const key = storageKey(user.id, user.hospitalId);
    const updated = [session, ...sessions];
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    setSessions(updated);
    setCurrentSession(null);

    // Sync to server
    try {
      await apiRequest('/data/screenings', {
        method: 'POST',
        body: JSON.stringify(session),
      });
    } catch (err) {
      const isTransient =
        isNetworkError(err) ||
        (err instanceof ApiError && (err.status >= 500 || err.status === 429));
      if (isTransient) {
        // Offline or transient failure: enqueue for retry; keep optimistic local record
        await enqueue(user.id, { type: 'add_screening', payload: session });
      } else {
        // Permanent 4xx client error: revert local write and surface the error
        const key = storageKey(user.id, user.hospitalId);
        await AsyncStorage.setItem(key, JSON.stringify(sessions));
        setSessions(sessions);
        throw err;
      }
    }

    return session;
  };

  return (
    <ScreeningContext.Provider
      value={{ sessions, currentSession, isLoading, startSession, recordResult, finalizeSession, loadSessions }}
    >
      {children}
    </ScreeningContext.Provider>
  );
}

export function useScreening() {
  const ctx = useContext(ScreeningContext);
  if (!ctx) throw new Error('useScreening must be used inside ScreeningProvider');
  return ctx;
}
