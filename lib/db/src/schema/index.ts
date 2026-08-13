import {
  pgTable,
  text,
  boolean,
  timestamp,
  integer,
  jsonb,
} from "drizzle-orm/pg-core";

// ── Users (hospital staff + super admin) ──────────────────────────────────────
export const usersTable = pgTable("hc_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull().default("patient"),
  hospitalId: text("hospital_id"),
  isActive: boolean("is_active").notNull().default(true),
  requiresPasswordChange: boolean("requires_password_change")
    .notNull()
    .default(false),
  passwordHash: text("password_hash").notNull(),
  /** Stored only for role=patient. Contains { id, firstName, lastName, email, phone, dateOfBirth, gender, createdAt } */
  patientData: jsonb("patient_data"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
export type InsertUser = typeof usersTable.$inferInsert;

// ── Hospitals ────────────────────────────────────────────────────────────────
export const hospitalsTable = pgTable("hc_hospitals", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  website: text("website"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Hospital = typeof hospitalsTable.$inferSelect;
export type InsertHospital = typeof hospitalsTable.$inferInsert;

// ── Appointments ─────────────────────────────────────────────────────────────
export const appointmentsTable = pgTable("hc_appointments", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  patientId: text("patient_id").notNull(),
  hospitalId: text("hospital_id"),
  audiologistId: text("audiologist_id").notNull(),
  audiologistName: text("audiologist_name").notNull(),
  serviceId: text("service_id").notNull(),
  serviceName: text("service_name").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  status: text("status").notNull().default("upcoming"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Appointment = typeof appointmentsTable.$inferSelect;
export type InsertAppointment = typeof appointmentsTable.$inferInsert;

// ── Screening sessions ────────────────────────────────────────────────────────
export const screeningsTable = pgTable("hc_screenings", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  patientId: text("patient_id").notNull(),
  hospitalId: text("hospital_id"),
  date: text("date").notNull(),
  durationSeconds: integer("duration_seconds").notNull(),
  results: jsonb("results").notNull(),
  leftEarOutcome: text("left_ear_outcome").notNull(),
  rightEarOutcome: text("right_ear_outcome").notNull(),
  overallRecommendation: text("overall_recommendation").notNull(),
  deviceType: text("device_type").notNull(),
  disclaimer: text("disclaimer").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Screening = typeof screeningsTable.$inferSelect;
export type InsertScreening = typeof screeningsTable.$inferInsert;

// ── Password reset tokens ─────────────────────────────────────────────────────
export const resetTokensTable = pgTable("hc_reset_tokens", {
  token: text("token").primaryKey(),
  userId: text("user_id").notNull(),
  userEmail: text("user_email").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ResetToken = typeof resetTokensTable.$inferSelect;
