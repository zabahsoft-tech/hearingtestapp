---
name: HearCare auth architecture
description: Dual-registry auth system — hospital users vs legacy patient users — and password reset flow.
---

## User registries

Two separate stores in AsyncStorage:

| Store | Key | Who |
|---|---|---|
| Hospital user registry | `@hearcare_hospital_users` | Staff + super admin — has `passwordHash`, `role`, `hospitalId` |
| Legacy patient sessions | `@hearcare_patient_${email}` | Self-service patients created via register/auto-create |
| Active session | `@hearcare_user` | The currently signed-in `AuthUser` |

Sign-in checks hospital registry first; falls back to patient key; falls back to auto-create demo patient.

## Super admin seed

Seeded on first boot if not present. Credentials: `superadmin@hearcare.com` / `HearCare@Admin1`. Role `super_admin`, `hospitalId: null`.

## Password encoding (mock)

`btoa(encodeURIComponent(password + ':hc_salt_v1'))` — NOT production-safe; replace with bcrypt/Supabase.

## Password reset flow

1. `requestPasswordReset(email)` → generates 6-digit token, stores in `@hearcare_reset_tokens` with 15-min expiry, returns token (shown on-screen in demo).
2. `resetPassword(token, newPassword)` → validates token, updates `passwordHash` in hospital user registry.
3. Admin variants: `triggerPasswordReset(userId)` in AdminContext, `setTempPassword(userId, pass)` sets `requiresPasswordChange: true`.
4. `requiresPasswordChange: true` on session → AuthGuard forces redirect to `/(auth)/change-password`.

## Hospital data scoping

Appointment and Screening contexts use `hospitalId`-keyed storage for staff users:
- Staff: `@hearcare_appointments_hospital_${hospitalId}`
- Patients: `@hearcare_appointments_${userId}` (unchanged)

**Why:** Hospital staff should share a unified record set per hospital, not see only their own personal data.
