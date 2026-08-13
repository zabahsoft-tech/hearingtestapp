import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db, usersTable, resetTokensTable } from "@workspace/db";
import { signToken } from "../lib/jwt";
import { requireAuth } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

/** High-entropy reset token: 32 random bytes → 64-char hex string.
 *  Replaces the former 6-digit numeric code that was trivially brute-forceable. */
function generateResetToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// ── In-memory rate limiters ───────────────────────────────────────────────────
// These reset on process restart; a Redis-backed limiter would be appropriate
// in a fully-scaled production environment. For this deployment the per-process
// limits are sufficient to prevent brute-force attacks.

interface RateEntry { count: number; resetAt: number }

/** Limit forgot-password requests to 3 per email per 15-minute window. */
const forgotRateMap = new Map<string, RateEntry>();

function checkForgotRate(email: string): boolean {
  const now = Date.now();
  const entry = forgotRateMap.get(email);
  if (!entry || now > entry.resetAt) {
    forgotRateMap.set(email, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 3) return false;
  entry.count++;
  return true;
}

/** Limit reset-password attempts to 5 per token per 15-minute window. */
const resetRateMap = new Map<string, RateEntry>();

function checkResetRate(token: string): boolean {
  const now = Date.now();
  const entry = resetRateMap.get(token);
  if (!entry || now > entry.resetAt) {
    resetRateMap.set(token, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count++;
  return true;
}

interface PatientData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  createdAt: string;
}

function buildUserResponse(user: typeof usersTable.$inferSelect) {
  const base = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    hospitalId: user.hospitalId,
    requiresPasswordChange: user.requiresPasswordChange,
  };
  if (user.role === "patient" && user.patientData) {
    return { ...base, patient: user.patientData as PatientData };
  }
  return base;
}

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as {
      email: string;
      password: string;
    };
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email.toLowerCase().trim()))
      .limit(1);

    if (!user) {
      res.status(401).json({ error: "No account found with this email." });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({
        error: "This account has been deactivated. Contact your administrator.",
      });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Incorrect password. Please try again." });
      return;
    }

    const token = await signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      hospitalId: user.hospitalId,
    });

    res.json({ token, user: buildUserResponse(user) });
  } catch (err) {
    logger.error({ err }, "login error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/auth/register  (patient self-registration)
router.post("/register", async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, dateOfBirth, gender } =
      req.body as {
        email: string;
        password: string;
        firstName: string;
        lastName: string;
        phone?: string;
        dateOfBirth?: string;
        gender?: string;
      };

    if (!email || !password || !firstName || !lastName) {
      res.status(400).json({ error: "Required fields missing." });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const [existing] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, normalizedEmail))
      .limit(1);

    if (existing) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const hash = await bcrypt.hash(password, 10);
    const id = generateId();
    const now = new Date();

    const patientRecord: PatientData = {
      id: generateId(),
      firstName,
      lastName,
      email: normalizedEmail,
      phone: phone ?? "",
      dateOfBirth: dateOfBirth ?? "1990-01-01",
      gender: gender ?? "prefer-not-to-say",
      createdAt: now.toISOString(),
    };

    await db.insert(usersTable).values({
      id,
      email: normalizedEmail,
      name: `${firstName} ${lastName}`,
      role: "patient",
      hospitalId: null,
      isActive: true,
      requiresPasswordChange: false,
      passwordHash: hash,
      patientData: patientRecord,
      createdAt: now,
    });

    const token = await signToken({ userId: id, email: normalizedEmail, role: "patient", hospitalId: null });

    res.status(201).json({
      token,
      user: {
        id,
        email: normalizedEmail,
        name: `${firstName} ${lastName}`,
        role: "patient",
        hospitalId: null,
        requiresPasswordChange: false,
        patient: patientRecord,
      },
    });
  } catch (err) {
    logger.error({ err }, "register error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req, res) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ error: "Account deactivated" });
      return;
    }

    res.json(buildUserResponse(user));
  } catch (err) {
    logger.error({ err }, "me error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/auth/logout (stateless JWT — client discards token)
router.post("/logout", (_req, res) => {
  res.json({ ok: true });
});

// POST /api/auth/forgot-password
// Security: the reset code is NEVER returned in the response body.
// It is logged server-side (simulating email delivery in this demo).
// Only admin-triggered resets (/api/admin/users/:id/reset-password) return codes
// because they require super_admin authentication.
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body as { email: string };
    if (!email) {
      res.status(400).json({ error: "Email is required." });
      return;
    }

    // Rate-limit before doing any DB work to avoid enumeration via timing
    const normalized = email.toLowerCase().trim();
    if (!checkForgotRate(normalized)) {
      res.status(429).json({ error: "Too many reset requests. Please wait before trying again." });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, normalized))
      .limit(1);

    // Always return 200 to avoid email enumeration
    if (!user || !user.isActive) {
      res.json({ ok: true });
      return;
    }

    const code = generateResetToken();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Invalidate old tokens
    await db
      .update(resetTokensTable)
      .set({ used: true })
      .where(eq(resetTokensTable.userId, user.id));

    await db.insert(resetTokensTable).values({
      token: code,
      userId: user.id,
      userEmail: user.email,
      expiresAt,
      used: false,
    });

    // In production this token would be delivered via email.
    // The raw token is intentionally NOT logged — it is a bearer credential.
    // For development/demo purposes only: set DEMO_LOG_RESET_TOKENS=true to log it.
    if (process.env.DEMO_LOG_RESET_TOKENS === "true") {
      logger.warn(
        { userId: user.id, email: user.email },
        `[DEMO ONLY] Password reset token logged — disable DEMO_LOG_RESET_TOKENS in production: ${code}`,
      );
    } else {
      logger.info({ userId: user.id }, "Password reset token generated (not logged)");
    }

    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "forgot-password error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/auth/reset-password
router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body as {
      token: string;
      newPassword: string;
    };
    if (!token || !newPassword || newPassword.length < 8) {
      res.status(400).json({ error: "Invalid request." });
      return;
    }

    // Rate-limit reset attempts per token to prevent brute-force on the token space
    if (!checkResetRate(token)) {
      res.status(429).json({ error: "Too many reset attempts. Please request a new reset link." });
      return;
    }

    const [entry] = await db
      .select()
      .from(resetTokensTable)
      .where(eq(resetTokensTable.token, token))
      .limit(1);

    if (!entry || entry.used) {
      res.status(400).json({ error: "Invalid or already-used reset code." });
      return;
    }
    if (new Date(entry.expiresAt) < new Date()) {
      res.status(400).json({ error: "This reset code has expired. Please request a new one." });
      return;
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await db
      .update(usersTable)
      .set({ passwordHash: hash, requiresPasswordChange: false })
      .where(eq(usersTable.id, entry.userId));

    await db
      .update(resetTokensTable)
      .set({ used: true })
      .where(eq(resetTokensTable.token, token));

    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "reset-password error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/auth/change-password
router.post("/change-password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    if (!newPassword || newPassword.length < 8) {
      res.status(400).json({ error: "New password must be at least 8 characters." });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Current password is incorrect." });
      return;
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await db
      .update(usersTable)
      .set({ passwordHash: hash, requiresPasswordChange: false })
      .where(eq(usersTable.id, user.id));

    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "change-password error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
