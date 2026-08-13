import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { eq, ne } from "drizzle-orm";
import { db, usersTable, hospitalsTable, resetTokensTable } from "@workspace/db";
import { requireAdmin, requireAuth } from "../middlewares/auth";

const router = Router();

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

/** High-entropy reset token — same generator as the public forgot-password flow. */
function generateResetToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

function sanitizeUser(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    hospitalId: u.hospitalId,
    isActive: u.isActive,
    requiresPasswordChange: u.requiresPasswordChange,
    createdAt: u.createdAt.toISOString(),
  };
}

function sanitizeHospital(h: typeof hospitalsTable.$inferSelect) {
  return {
    id: h.id,
    name: h.name,
    address: h.address,
    phone: h.phone,
    email: h.email,
    website: h.website,
    isActive: h.isActive,
    createdAt: h.createdAt.toISOString(),
  };
}

// ── Hospitals ────────────────────────────────────────────────────────────────

// GET /api/admin/hospitals
router.get("/hospitals", requireAdmin, async (_req, res) => {
  try {
    const all = await db.select().from(hospitalsTable).orderBy(hospitalsTable.createdAt);
    res.json(all.map(sanitizeHospital));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/hospitals
// Accepts a client-supplied `id` for idempotent offline-first creates.
router.post("/hospitals", requireAdmin, async (req, res) => {
  try {
    const { id: clientId, name, address, phone, email, website, isActive } = req.body as {
      id?: string;
      name: string;
      address: string;
      phone?: string;
      email?: string;
      website?: string;
      isActive?: boolean;
    };
    if (!name || !address) {
      res.status(400).json({ error: "Name and address are required." });
      return;
    }
    const id = clientId || generateId();
    const [hospital] = await db
      .insert(hospitalsTable)
      .values({
        id,
        name,
        address,
        phone: phone ?? "",
        email: email ?? "",
        website: website ?? null,
        isActive: isActive ?? true,
        createdAt: new Date(),
      })
      .onConflictDoUpdate({
        target: hospitalsTable.id,
        set: { name, address, phone: phone ?? "", email: email ?? "", website: website ?? null, isActive: isActive ?? true },
      })
      .returning();
    res.status(201).json(sanitizeHospital(hospital));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/admin/hospitals/:id
router.patch("/hospitals/:id", requireAdmin, async (req, res) => {
  try {
    const id = String(req.params["id"]);
    const patch = req.body as Partial<{
      name: string;
      address: string;
      phone: string;
      email: string;
      website: string;
      isActive: boolean;
    }>;
    const [updated] = await db
      .update(hospitalsTable)
      .set(patch)
      .where(eq(hospitalsTable.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "Hospital not found." });
      return;
    }
    res.json(sanitizeHospital(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Users ────────────────────────────────────────────────────────────────────

// GET /api/admin/users
router.get("/users", requireAdmin, async (_req, res) => {
  try {
    const all = await db
      .select()
      .from(usersTable)
      .where(ne(usersTable.role, "super_admin"))
      .orderBy(usersTable.createdAt);
    res.json(all.map(sanitizeUser));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/users
// Accepts a client-supplied `id` for idempotent offline-first creates.
router.post("/users", requireAdmin, async (req, res) => {
  try {
    const { id: clientId, email, name, role, hospitalId, password } = req.body as {
      id?: string;
      email: string;
      name: string;
      role: string;
      hospitalId: string | null;
      password: string;
    };
    if (!email || !name || !role || !password) {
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
      // Idempotent: if the same email already exists (e.g. from a prior offline sync),
      // return the existing record rather than an error.
      res.status(201).json(sanitizeUser(existing));
      return;
    }
    const hash = await bcrypt.hash(password, 10);
    const id = clientId || generateId();
    const [user] = await db
      .insert(usersTable)
      .values({
        id,
        email: normalizedEmail,
        name: name.trim(),
        role,
        hospitalId: hospitalId ?? null,
        isActive: true,
        requiresPasswordChange: true,
        passwordHash: hash,
        createdAt: new Date(),
      })
      .returning();
    res.status(201).json(sanitizeUser(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/admin/users/:id
router.patch("/users/:id", requireAdmin, async (req, res) => {
  try {
    const id = String(req.params["id"]);
    const allowed = ["name", "role", "hospitalId", "isActive", "requiresPasswordChange"] as const;
    const patch: Record<string, unknown> = {};
    for (const key of allowed) {
      if (key in req.body) patch[key] = (req.body as Record<string, unknown>)[key];
    }
    const [updated] = await db
      .update(usersTable)
      .set(patch)
      .where(eq(usersTable.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    res.json(sanitizeUser(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/users/:id/reset-password
router.post("/users/:id/reset-password", requireAdmin, async (req, res) => {
  try {
    const id = String(req.params["id"]);
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, id))
      .limit(1);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    if (!user.isActive) {
      res.status(400).json({ error: "Cannot reset password for a deactivated account." });
      return;
    }

    const code = generateResetToken();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await db
      .update(resetTokensTable)
      .set({ used: true })
      .where(eq(resetTokensTable.userId, id));

    await db.insert(resetTokensTable).values({
      token: code,
      userId: id,
      userEmail: user.email,
      expiresAt,
      used: false,
    });

    res.json({ code });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/users/:id/temp-password
router.post("/users/:id/temp-password", requireAdmin, async (req, res) => {
  try {
    const id = String(req.params["id"]);
    const { password } = req.body as { password: string };
    if (!password || password.length < 8) {
      res.status(400).json({ error: "Temporary password must be at least 8 characters." });
      return;
    }
    const hash = await bcrypt.hash(password, 10);
    const [updated] = await db
      .update(usersTable)
      .set({ passwordHash: hash, requiresPasswordChange: true })
      .where(eq(usersTable.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
