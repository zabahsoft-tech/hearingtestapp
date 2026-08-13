/**
 * drainSyncQueue — reads pending offline operations for the given user and
 * replays them to the API server in order.
 *
 * Key guarantees:
 * - Per-user single-flight: concurrent callers (AppointmentContext, ScreeningContext,
 *   AuthContext) all receive the same in-progress promise and never race on the queue.
 * - Transient failures (5xx, 429, network errors) are retained in the queue for the
 *   next reconnect; only confirmed client errors (4xx excluding 429) are discarded.
 * - Ops are scoped by userId so cross-account replay is impossible.
 * - Server endpoints are idempotent (upsert on client-generated ID), so retrying
 *   a previously-synced op is safe.
 */

import type { SyncOp } from './syncQueue';
import { getQueue, removeFromQueue } from './syncQueue';
import { apiRequest, ApiError } from './api';

export interface DrainResult {
  synced: number;
  /** Permanently failed ops (4xx client errors). Callers remove associated local records. */
  failedOps: SyncOp[];
  /** Drain stopped early due to a transient failure; remaining ops stay queued. */
  stopped: boolean;
}

/** Returns true only for confirmed-unrecoverable client errors (4xx, not 429). */
function isPermanentError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return false;
  return err.status >= 400 && err.status < 500 && err.status !== 429;
}

async function executeOp(op: SyncOp): Promise<void> {
  switch (op.type) {
    case 'add_appointment':
      await apiRequest('/data/appointments', { method: 'POST', body: JSON.stringify(op.payload) });
      break;
    case 'cancel_appointment':
      await apiRequest(`/data/appointments/${op.payload.id}/cancel`, { method: 'PATCH' });
      break;
    case 'add_screening':
      await apiRequest('/data/screenings', { method: 'POST', body: JSON.stringify(op.payload) });
      break;
    case 'create_hospital':
      await apiRequest('/admin/hospitals', { method: 'POST', body: JSON.stringify(op.payload) });
      break;
    case 'update_hospital':
      await apiRequest(`/admin/hospitals/${op.payload.id}`, { method: 'PATCH', body: JSON.stringify(op.payload.patch) });
      break;
    case 'update_user':
      await apiRequest(`/admin/users/${op.payload.id}`, { method: 'PATCH', body: JSON.stringify(op.payload.patch) });
      break;
    case 'update_patient_profile':
      await apiRequest('/data/profile', { method: 'PATCH', body: JSON.stringify(op.payload) });
      break;
    // 'create_user' is never queued — requires online for bcrypt server-side hashing
  }
}

async function _drain(userId: string): Promise<DrainResult> {
  const allOps = await getQueue();
  const userOps = allOps.filter((op) => op.userId === userId);
  if (userOps.length === 0) return { synced: 0, failedOps: [], stopped: false };

  let synced = 0;
  const failedOps: SyncOp[] = [];
  let stopped = false;

  for (const op of userOps) {
    try {
      await executeOp(op);
      await removeFromQueue(op.id);
      synced++;
    } catch (err) {
      if (isPermanentError(err)) {
        // Confirmed unrecoverable client error (4xx, not 429): discard and record
        // so callers can remove any associated optimistic local record.
        await removeFromQueue(op.id);
        failedOps.push(op);
      } else {
        // Transient: network error, 5xx, 429, or unknown — keep in queue and stop.
        // The next reconnect will retry from this op.
        stopped = true;
        break;
      }
    }
  }

  return { synced, failedOps, stopped };
}

/**
 * Per-user single-flight drain.
 * If a drain for this user is already in progress, returns the same promise
 * so multiple concurrent callers (AuthContext, AppointmentContext, ScreeningContext)
 * share one execution rather than racing on the same queue.
 */
const drainInFlight = new Map<string, Promise<DrainResult>>();

export async function drainSyncQueue(userId: string): Promise<DrainResult> {
  const existing = drainInFlight.get(userId);
  if (existing) return existing;

  const promise = _drain(userId).finally(() => drainInFlight.delete(userId));
  drainInFlight.set(userId, promise);
  return promise;
}
