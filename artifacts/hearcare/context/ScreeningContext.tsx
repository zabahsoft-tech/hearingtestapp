import React, { createContext, useContext, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ScreeningSession, FrequencyResult, EarOutcome, OverallOutcome } from '@/types/models';
import { TEST_FREQUENCIES, SCREENING_DISCLAIMER } from '@/types/models';
import { useAuth } from './AuthContext';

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

/**
 * Returns the AsyncStorage key for this user's screening sessions.
 * - Hospital staff (has hospitalId): scoped to the hospital.
 * - Patient / legacy users: scoped to their own user ID (existing behaviour).
 */
function storageKey(userId: string, hospitalId?: string | null): string {
  if (hospitalId) return `${BASE_KEY}_hospital_${hospitalId}`;
  return `${BASE_KEY}_${userId}`;
}

/**
 * Classify a single ear based on its worst threshold across all tested frequencies.
 * Uses thresholdDb when available; falls back to responded boolean for older sessions.
 *
 * dB HL classification (WHO / British Society of Audiology):
 *   ≤ 25 dB  → Normal
 *   26–40 dB → Mild loss   → "possible-loss"
 *   > 40 dB  → Moderate+  → "refer"
 *
 * High-frequency bias: a single high-freq (≥ 2000 Hz) result > 40 dB always triggers "refer".
 */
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

  // Legacy fallback: boolean-based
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
  const [sessions, setSessions] = useState<ScreeningSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentSession, setCurrentSession] = useState<Partial<ScreeningSession> | null>(null);
  const [sessionStart, setSessionStart] = useState<number>(0);

  const loadSessions = async () => {
    if (!user) {
      setSessions([]);
      return;
    }
    setIsLoading(true);
    try {
      const key = storageKey(user.id, user.hospitalId);
      const raw = await AsyncStorage.getItem(key);
      setSessions(raw ? JSON.parse(raw) : []);
    } catch {
      setSessions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const startSession = () => {
    setSessionStart(Date.now());
    setCurrentSession({
      id: generateId(),
      patientId: user?.patient?.id ?? user?.id ?? '',
      date: new Date().toISOString(),
      results: [],
      deviceType: 'standard-headphone',
      hospitalId: user?.hospitalId ?? undefined,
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
      hospitalId: user.hospitalId ?? undefined,
    };

    const key = storageKey(user.id, user.hospitalId);
    const updated = [session, ...sessions];
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    setSessions(updated);
    setCurrentSession(null);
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
