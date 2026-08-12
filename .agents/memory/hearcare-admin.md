---
name: HearCare admin dashboard
description: Super-admin screen structure, routing rules, and AdminContext responsibilities.
---

## Route structure

`app/(admin)/` — Stack navigator, no tabs.

| File | Purpose |
|---|---|
| `index.tsx` | Dashboard: stats, quick actions, recent hospitals/users |
| `hospitals.tsx` | List with search + active/inactive filter |
| `hospital-create.tsx` | Create form |
| `hospital-edit.tsx` | Edit + assigned staff list + activate/deactivate banner |
| `users.tsx` | List with search + filter, shows role badge and hospital |
| `user-create.tsx` | Create with role picker + hospital picker |
| `user-edit.tsx` | Edit + password management (reset code modal + temp password modal) |

## AuthGuard routing rules

- `super_admin` → `/(admin)` (any other route redirects here)
- `requiresPasswordChange: true` → `/(auth)/change-password` (checked before role routing)
- All other authenticated roles → `/(tabs)` (existing patient-facing tabs)

## AdminContext storage keys

- `@hearcare_hospitals` — Hospital[]
- `@hearcare_hospital_users` — HospitalUser[] (shared with AuthContext)
- `@hearcare_reset_tokens` — PasswordResetToken[] (shared with AuthContext)

## New hospital users

Always created with `requiresPasswordChange: true` so they set their own password on first login.

**Why:** Prevents admins from knowing staff passwords long-term.
