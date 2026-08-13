---
name: HearCare auth architecture
description: Durable decisions about auth, data scoping, and offline behaviour in HearCare
---

## Auth model
- Real bcrypt + JWT issued by API server; stored in AsyncStorage
- Session restore on app mount: if online, validate with `/auth/me`; if offline, trust cache
- Sign-in **always requires network** — session-restore-on-mount handles "stay signed in offline"
- All data endpoints use a live DB check on every request (prevents stale role/hospitalId claims)

## Hospital scoping
- Staff users have `hospitalId` in DB; always authoritative from DB, never from client
- Patient users have `hospitalId: null` in DB
- Patient appointment/screening **writes** require a valid active `hospitalId` from the client — server rejects writes without one (400)
- Patient `hospitalId` validated against `hc_hospitals` where `isActive=true`
- Patient appointment/screening **queries** filter by `patientId` (not userId) — staff-created records for the patient are visible to them
- Staff queries filter by `hospitalId`; patient cancellation by `userId`; staff cancellation by `hospitalId`

## Offline hospital cache
- Booking screen and ScreeningContext both fetch `/data/hospitals` and persist to AsyncStorage (shared cache key)
- On mount, each loads from cache first (offline-capable), then refreshes from network
- Cache must be cleared on sign-out to prevent cross-account data leakage

## Offline sync queue
- Queue ops scoped per `userId`; cleared on sign-out (no cross-account replay)
- Drain is single-flight per userId (concurrent drains share one promise)
- Transient errors (5xx, 429, network) stay queued; permanent 4xx are discarded
- Drain effects trigger on BOTH offline→online transition AND user appearance while online (cold-start path) — tracked via `lastDrainedUser` ref

## Password reset
- `POST /auth/forgot-password` never logs or returns the raw token — it is stored in DB only
- `DEMO_LOG_RESET_TOKENS=true` enables logging for local demo only; must NOT be in shared or production env
- Admin-triggered reset also uses 64-char hex tokens; requires online
- Rate limiting enforced server-side (3/email/15min and 5/token/15min)

## Key constraints
- User creation requires online — plaintext passwords must never enter the sync queue
- Super admin seeded from `SUPER_ADMIN_PASSWORD` env var at startup; skips if unset
- Mock audiologists in booking flow are a known placeholder — real audiologist-per-hospital fetch is a pending improvement

**Why:** Moved from mock btoa auth to real bcrypt+JWT so accounts are persistent and multi-device, while still working offline for already-signed-in users via cached session.
