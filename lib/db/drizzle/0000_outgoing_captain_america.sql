CREATE TABLE IF NOT EXISTS "hc_appointments" (
"id" text PRIMARY KEY NOT NULL,
"user_id" text NOT NULL,
"patient_id" text NOT NULL,
"hospital_id" text,
"audiologist_id" text NOT NULL,
"audiologist_name" text NOT NULL,
"service_id" text NOT NULL,
"service_name" text NOT NULL,
"date" text NOT NULL,
"time" text NOT NULL,
"duration_minutes" integer NOT NULL,
"status" text DEFAULT 'upcoming' NOT NULL,
"notes" text,
"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "hc_hospitals" (
"id" text PRIMARY KEY NOT NULL,
"name" text NOT NULL,
"address" text NOT NULL,
"phone" text DEFAULT '' NOT NULL,
"email" text DEFAULT '' NOT NULL,
"website" text,
"is_active" boolean DEFAULT true NOT NULL,
"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "hc_reset_tokens" (
"token" text PRIMARY KEY NOT NULL,
"user_id" text NOT NULL,
"user_email" text NOT NULL,
"expires_at" timestamp NOT NULL,
"used" boolean DEFAULT false NOT NULL,
"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "hc_screenings" (
"id" text PRIMARY KEY NOT NULL,
"user_id" text NOT NULL,
"patient_id" text NOT NULL,
"hospital_id" text,
"date" text NOT NULL,
"duration_seconds" integer NOT NULL,
"results" jsonb NOT NULL,
"left_ear_outcome" text NOT NULL,
"right_ear_outcome" text NOT NULL,
"overall_recommendation" text NOT NULL,
"device_type" text NOT NULL,
"disclaimer" text DEFAULT '' NOT NULL,
"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "hc_users" (
"id" text PRIMARY KEY NOT NULL,
"email" text NOT NULL,
"name" text NOT NULL,
"role" text DEFAULT 'patient' NOT NULL,
"hospital_id" text,
"is_active" boolean DEFAULT true NOT NULL,
"requires_password_change" boolean DEFAULT false NOT NULL,
"password_hash" text NOT NULL,
"patient_data" jsonb,
"created_at" timestamp DEFAULT now() NOT NULL,
CONSTRAINT "hc_users_email_unique" UNIQUE("email")
);
