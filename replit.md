# HearCare

A production-ready audiology mobile app for HearCare hospital. Patients can book appointments with specialist audiologists, complete guided hearing screenings, view their results history, and access hospital contact information. Built with mock repositories that are ready to swap for Supabase and Firebase.

## Run & Operate

- `pnpm --filter @workspace/hearcare run dev` — start the Expo dev server
- `pnpm --filter @workspace/api-server run dev` — run the shared API server (port 8080)
- Scan the QR code in the Replit URL bar with **Expo Go** to test on a physical device

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- **Mobile:** Expo (SDK 54) + Expo Router (file-based routing)
- **State:** React Query + React Context + AsyncStorage
- **UI:** React Native StyleSheet, expo-linear-gradient, @expo/vector-icons (Ionicons)
- **Fonts:** Inter (400/500/600/700) via @expo-google-fonts/inter
- **Auth/Data:** Mock repositories (swap for Supabase — see below)
- **Notifications:** Firebase Cloud Messaging ready (interface defined, not wired)
- **Bluetooth:** Interface prepared for certified audiometer hardware

## Where things live

```
artifacts/hearcare/
  app/
    _layout.tsx              # Root layout — auth guard, providers
    onboarding.tsx           # 3-slide intro carousel
    (auth)/                  # Sign in + registration
    (tabs)/                  # Home, Appointments, Results, Profile
    booking/                 # 4-step appointment booking flow
    screening/               # 5-step hearing screening flow
    hospital.tsx             # Hospital contact & location
  context/
    AuthContext.tsx           # Auth state (mock — swap for Supabase)
    AppointmentContext.tsx    # Appointment CRUD (AsyncStorage)
    ScreeningContext.tsx      # Screening session state (AsyncStorage)
  components/ui/
    Button.tsx, Card.tsx, SafetyNotice.tsx, StatusBadge.tsx
  constants/colors.ts         # Navy/teal healthcare palette (light + dark)
  types/models.ts             # All strongly-typed data models + mock data
```

## Architecture decisions

- **Repository pattern with mocks:** All data operations go through context providers. AsyncStorage is the current backing store; replace with Supabase by swapping context implementations — no screen code changes needed.
- **Medical safety first:** `SafetyNotice` component appears on every screening screen. The disclaimer string is centralised in `types/models.ts` as `SCREENING_DISCLAIMER`.
- **No audio library:** The hearing test is a visual mock (simulates tone with a timer). A real implementation would use `expo-av` with a generated sine wave or pre-recorded tone files — the `FrequencyResult` model captures response time for a real implementation.
- **Bluetooth interface ready:** `BluetoothDevice` model and `deviceType` field on `ScreeningSession` are defined but the pairing UI is not yet built. When a certified audiometer is connected, `deviceType` should switch from `'standard-headphone'` to `'certified-audiometer'` and the disclaimer language updates accordingly.
- **Dark mode:** Full dark palette defined in `constants/colors.ts`; `useColors()` switches automatically.

## How to connect Supabase later

1. Create a Supabase project and copy `SUPABASE_URL` + `SUPABASE_ANON_KEY`
2. Add them as Replit secrets (or to `.env`)
3. Replace the mock implementations in `context/AuthContext.tsx`, `context/AppointmentContext.tsx`, and `context/ScreeningContext.tsx` with `@supabase/supabase-js` calls
4. Run `pnpm --filter @workspace/db run push` to sync schema (or use Supabase migrations)

## How to connect Firebase (push notifications) later

1. Create a Firebase project, download `google-services.json` (Android) and `GoogleService-Info.plist` (iOS)
2. Add `expo-notifications` and `@react-native-firebase/messaging`
3. Add Firebase plugin to `app.json` under `plugins`
4. Use `expo-notifications` API to register for push tokens and handle incoming messages

## Android & iOS release

- **iOS (App Store):** Use Replit's built-in **Expo Launch** (click Publish in the workspace). Handles production build and App Store submission.
- **Android (Google Play):** Run `eas build --platform android` locally after installing EAS CLI.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Never use `npx expo start` directly — use the `WorkflowsRestart` tool or the Replit workflow panel. The workflow injects `PORT`, `REPLIT_EXPO_DEV_DOMAIN`, and other required env vars.
- `expo-crypto` v55+ crashes in Expo Go — use `Date.now().toString() + Math.random().toString(36).substr(2, 9)` for IDs instead.
- The hearing test tone is a MOCK — no audio is actually played. See architecture decisions above for how to implement real tones.
