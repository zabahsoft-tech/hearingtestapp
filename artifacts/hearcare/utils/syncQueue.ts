import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Appointment, ScreeningSession, Hospital, HospitalUser } from '@/types/models';

const QUEUE_KEY = '@hearcare_sync_queue';

// ──────────────────────────────────────────────────────────────────────────────
// Sync operation types
// Each op is tagged with the userId of the account that created it so that
// drain calls can filter to the currently authenticated user only, preventing
// cross-account replay when sessions switch on a shared device.
// ──────────────────────────────────────────────────────────────────────────────
export type SyncOp =
  | { id: string; userId: string; type: 'add_appointment'; payload: Appointment; createdAt: string }
  | { id: string; userId: string; type: 'cancel_appointment'; payload: { id: string }; createdAt: string }
  | { id: string; userId: string; type: 'add_screening'; payload: ScreeningSession; createdAt: string }
  | { id: string; userId: string; type: 'create_hospital'; payload: Omit<Hospital, 'createdAt'> & { password?: string }; createdAt: string }
  | { id: string; userId: string; type: 'update_hospital'; payload: { id: string; patch: Partial<Hospital> }; createdAt: string }
  | { id: string; userId: string; type: 'update_user'; payload: { id: string; patch: Partial<HospitalUser> }; createdAt: string }
  /** Patient profile patch — drained before /auth/me so the server has the latest data */
  | { id: string; userId: string; type: 'update_patient_profile'; payload: Record<string, unknown>; createdAt: string };

function genId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 6);
}

export async function getQueue(): Promise<SyncOp[]> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function enqueue(
  userId: string,
  op: Omit<SyncOp, 'id' | 'userId' | 'createdAt'>,
): Promise<void> {
  const queue = await getQueue();
  const item = { ...op, id: genId(), userId, createdAt: new Date().toISOString() } as SyncOp;
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify([...queue, item]));
}

export async function removeFromQueue(id: string): Promise<void> {
  const queue = await getQueue();
  await AsyncStorage.setItem(
    QUEUE_KEY,
    JSON.stringify(queue.filter((op) => op.id !== id)),
  );
}

/** Remove all pending ops for a specific user (call on sign-out). */
export async function clearUserQueue(userId: string): Promise<void> {
  const queue = await getQueue();
  await AsyncStorage.setItem(
    QUEUE_KEY,
    JSON.stringify(queue.filter((op) => op.userId !== userId)),
  );
}

export async function clearQueue(): Promise<void> {
  await AsyncStorage.removeItem(QUEUE_KEY);
}
