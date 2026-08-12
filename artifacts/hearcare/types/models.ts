// ──────────────────────────────────────────
// HearCare – Strongly-typed data models
// ──────────────────────────────────────────

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string; // YYYY-MM-DD
  gender: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  createdAt: string;
}

export interface Audiologist {
  id: string;
  name: string;
  title: string;
  specialty: string;
  bio: string;
  yearsExperience: number;
  availableDays: WeekDay[];
}

export type WeekDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface HospitalService {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  icon: string; // Ionicons name
  category: 'diagnostic' | 'therapeutic' | 'pediatric' | 'screening';
}

export interface Appointment {
  id: string;
  patientId: string;
  audiologistId: string;
  audiologistName: string;
  serviceId: string;
  serviceName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  durationMinutes: number;
  status: 'upcoming' | 'completed' | 'cancelled';
  notes?: string;
  createdAt: string;
  hospitalId?: string; // scoped for hospital users
}

export interface FrequencyResult {
  frequency: number; // Hz
  ear: 'left' | 'right';
  responded: boolean;
  responseTimeMs?: number;
  /** Estimated hearing threshold in dB HL for this frequency (mock in standard headphone mode) */
  thresholdDb?: number;
}

export type EarOutcome = 'normal' | 'possible-loss' | 'refer';
export type OverallOutcome = 'normal' | 'recommend-appointment';

export interface ScreeningSession {
  id: string;
  patientId: string;
  date: string; // ISO timestamp
  durationSeconds: number;
  results: FrequencyResult[];
  leftEarOutcome: EarOutcome;
  rightEarOutcome: EarOutcome;
  overallRecommendation: OverallOutcome;
  deviceType: 'standard-headphone' | 'certified-audiometer';
  disclaimer: string;
  hospitalId?: string; // scoped for hospital users
}

export interface BluetoothDevice {
  id: string;
  name: string;
  deviceType: 'certified-audiometer' | 'standard-headphone';
  isConnected: boolean;
  isCertified: boolean;
  firmwareVersion?: string;
}

// ──────────────────────────────────────────
// User roles & hospital management
// ──────────────────────────────────────────

export type UserRole =
  | 'patient'       // legacy self-service patient account
  | 'super_admin'   // platform-level administrator
  | 'hospital_admin'
  | 'audiologist'
  | 'receptionist';

export interface Hospital {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  isActive: boolean;
  createdAt: string;
}

/** Hospital staff / admin user stored in the system-wide user registry */
export interface HospitalUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  hospitalId: string | null; // null for super_admin
  isActive: boolean;
  createdAt: string;
  passwordHash: string; // mock: btoa(password+salt)
  requiresPasswordChange?: boolean;
}

/** Short-lived password-reset token (mock email flow) */
export interface PasswordResetToken {
  token: string;       // 6-digit numeric code shown to user in demo
  userId: string;
  userEmail: string;
  expiresAt: string;   // ISO timestamp; valid for 15 minutes
  used: boolean;
}

// ──────────────────────────────────────────
// Auth types
// ──────────────────────────────────────────

/** Session user — stored in AsyncStorage when signed in */
export interface AuthUser {
  id: string;
  email: string;
  /** If missing on legacy records, treat as 'patient' */
  role?: UserRole;
  /** Display name (hospital staff) or derived from patient data */
  name?: string;
  /** null for super_admin, set for all other staff */
  hospitalId?: string | null;
  /** Legacy: only present for patient-role users */
  patient?: Patient;
  requiresPasswordChange?: boolean;
}

export interface SignInCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: Patient['gender'];
  password: string;
}

// ──────────────────────────────────────────
// Mock / seed data
// ──────────────────────────────────────────

export const MOCK_AUDIOLOGISTS: Audiologist[] = [
  {
    id: 'a1',
    name: 'Dr. Sarah Mitchell',
    title: 'Au.D., CCC-A',
    specialty: 'Adult Diagnostics & Hearing Aids',
    bio: 'Specialist in comprehensive audiological evaluations and hearing aid fittings with 12 years of experience.',
    yearsExperience: 12,
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu'],
  },
  {
    id: 'a2',
    name: 'Dr. James Chen',
    title: 'Ph.D., Audiologist',
    specialty: 'Pediatric Audiology',
    bio: 'Dedicated to early hearing screening and intervention for children from infancy through adolescence.',
    yearsExperience: 9,
    availableDays: ['Mon', 'Wed', 'Fri'],
  },
  {
    id: 'a3',
    name: 'Dr. Priya Nair',
    title: 'Au.D., FAAA',
    specialty: 'Tinnitus & Balance Disorders',
    bio: 'Board-certified audiologist specialising in tinnitus management and vestibular rehabilitation.',
    yearsExperience: 15,
    availableDays: ['Tue', 'Thu', 'Fri', 'Sat'],
  },
];

export const MOCK_SERVICES: HospitalService[] = [
  {
    id: 's1',
    name: 'Diagnostic Audiometry',
    description: 'Full pure-tone and speech audiometry evaluation using calibrated equipment.',
    durationMinutes: 60,
    icon: 'ear-outline',
    category: 'diagnostic',
  },
  {
    id: 's2',
    name: 'Pediatric Hearing Assessment',
    description: 'Age-appropriate hearing tests for infants, toddlers, and children.',
    durationMinutes: 45,
    icon: 'people-outline',
    category: 'pediatric',
  },
  {
    id: 's3',
    name: 'Tinnitus Consultation',
    description: 'Assessment and management strategies for tinnitus (ringing in the ears).',
    durationMinutes: 50,
    icon: 'help-circle-outline',
    category: 'therapeutic',
  },
  {
    id: 's4',
    name: 'Hearing Aid Fitting & Review',
    description: 'Professional fitting, programming, and follow-up for hearing aid devices.',
    durationMinutes: 45,
    icon: 'hardware-chip-outline',
    category: 'therapeutic',
  },
  {
    id: 's5',
    name: 'Newborn Hearing Screening',
    description: 'Automated otoacoustic emissions (AOAE) screening for newborns.',
    durationMinutes: 30,
    icon: 'medical-outline',
    category: 'screening',
  },
  {
    id: 's6',
    name: 'Balance & Vestibular Testing',
    description: 'Videonystagmography (VNG) and other balance function assessments.',
    durationMinutes: 90,
    icon: 'body-outline',
    category: 'diagnostic',
  },
];

export const SCREENING_DISCLAIMER =
  'This is a preliminary hearing screening only and does not replace a test by a qualified audiologist using calibrated equipment. Results must not be used for medical diagnosis or treatment decisions.';

export const TEST_FREQUENCIES = [250, 500, 1000, 2000, 4000, 8000]; // Hz — standard audiogram range
