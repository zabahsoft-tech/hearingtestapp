import { Router } from "express";
import { and, eq, or } from "drizzle-orm";
import { db, appointmentsTable, screeningsTable, usersTable, hospitalsTable } from "@workspace/db";
import { requireAuthLive } from "../middlewares/auth";

const router = Router();

// ── Hospitals (public read — any authenticated user) ──────────────────────────

// GET /api/data/hospitals — returns active hospitals with public fields only.
// Used by the patient booking flow to obtain a valid hospitalId.
router.get("/hospitals", requireAuthLive, async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: hospitalsTable.id,
        name: hospitalsTable.name,
        address: hospitalsTable.address,
        phone: hospitalsTable.phone,
        email: hospitalsTable.email,
      })
      .from(hospitalsTable)
      .where(eq(hospitalsTable.isActive, true))
      .orderBy(hospitalsTable.name);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Appointments ─────────────────────────────────────────────────────────────

// GET /api/data/appointments
router.get("/appointments", requireAuthLive, async (req, res) => {
  try {
    const user = req.user!;
    // Patients see all appointments where they are the patient (patientId = their userId),
    // including records a staff member created for them. Staff see all records for their hospital.
    const whereClause =
      user.role === "patient" || !user.hospitalId
        ? eq(appointmentsTable.patientId, user.userId)
        : eq(appointmentsTable.hospitalId, user.hospitalId);

    const rows = await db
      .select()
      .from(appointmentsTable)
      .where(whereClause)
      .orderBy(appointmentsTable.createdAt);

    res.json(
      rows.map((a) => ({
        id: a.id,
        patientId: a.patientId,
        audiologistId: a.audiologistId,
        audiologistName: a.audiologistName,
        serviceId: a.serviceId,
        serviceName: a.serviceName,
        date: a.date,
        time: a.time,
        durationMinutes: a.durationMinutes,
        status: a.status,
        notes: a.notes,
        hospitalId: a.hospitalId,
        createdAt: a.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/data/appointments
router.post("/appointments", requireAuthLive, async (req, res) => {
  try {
    const user = req.user!;
    const body = req.body as {
      id?: string;
      patientId: string;
      audiologistId: string;
      audiologistName: string;
      serviceId: string;
      serviceName: string;
      date: string;
      time: string;
      durationMinutes: number;
      status?: string;
      notes?: string;
      hospitalId?: string;
      createdAt?: string;
    };

    const id = body.id ?? (Date.now().toString() + Math.random().toString(36).substr(2, 9));

    // Upsert: if ID already exists (from sync queue), skip
    const [existing] = await db
      .select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, id))
      .limit(1);
    if (existing) {
      res.json({ id, synced: true });
      return;
    }

    // Determine the authoritative hospitalId for this record:
    // - Staff: always the user's own hospital from the DB (immutable server-side)
    // - Patient: validate the client-supplied hospitalId against an active hospital in the DB
    //   (patients have hospitalId=null in the DB; the booking hospital is a booking relationship)
    let recordHospitalId: string | null;
    if (user.hospitalId) {
      recordHospitalId = user.hospitalId;
    } else if (body.hospitalId) {
      const [hosp] = await db
        .select({ id: hospitalsTable.id })
        .from(hospitalsTable)
        .where(and(eq(hospitalsTable.id, body.hospitalId), eq(hospitalsTable.isActive, true)))
        .limit(1);
      if (!hosp) {
        res.status(400).json({ error: "Invalid or inactive hospital." });
        return;
      }
      recordHospitalId = body.hospitalId;
    } else {
      // Patient supplied no hospitalId — reject rather than create an unscoped record
      // that staff cannot see. The booking UI always provides a hospitalId from
      // GET /api/data/hospitals; this guards against stale clients and direct API calls.
      res.status(400).json({ error: "A valid active hospital is required for patient appointments." });
      return;
    }

    // patientId: patients always book for themselves (derived from auth).
    // Staff must supply a patientId that maps to a real, active patient in the system.
    let patientId: string;
    if (user.role === 'patient') {
      patientId = user.userId;
    } else {
      if (!body.patientId) {
        res.status(400).json({ error: "patientId is required for staff-created appointments." });
        return;
      }
      const [targetPatient] = await db
        .select({ id: usersTable.id })
        .from(usersTable)
        .where(and(eq(usersTable.id, body.patientId), eq(usersTable.role, 'patient'), eq(usersTable.isActive, true)))
        .limit(1);
      if (!targetPatient) {
        res.status(400).json({ error: "Patient not found or not eligible." });
        return;
      }
      patientId = body.patientId;
    }

    const [row] = await db
      .insert(appointmentsTable)
      .values({
        id,
        userId: user.userId,
        patientId,
        hospitalId: recordHospitalId,
        audiologistId: body.audiologistId,
        audiologistName: body.audiologistName,
        serviceId: body.serviceId,
        serviceName: body.serviceName,
        date: body.date,
        time: body.time,
        durationMinutes: body.durationMinutes,
        status: body.status ?? "upcoming",
        notes: body.notes ?? null,
        createdAt: body.createdAt ? new Date(body.createdAt) : new Date(),
      })
      .returning();

    res.status(201).json({ id: row.id, synced: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/data/appointments/:id/cancel
router.patch("/appointments/:id/cancel", requireAuthLive, async (req, res) => {
  try {
    const id = String(req.params["id"]);
    const user = req.user!;

    // Authorization predicate:
    // - Patient: can only cancel their own appointments (created by them)
    // - Hospital staff: can cancel any appointment in their hospital (so they can
    //   cancel patient-created appointments visible in the hospital queue)
    const whereClause =
      user.role === "patient" || !user.hospitalId
        ? and(eq(appointmentsTable.id, id), eq(appointmentsTable.userId, user.userId))
        : and(eq(appointmentsTable.id, id), eq(appointmentsTable.hospitalId, user.hospitalId));

    const result = await db
      .update(appointmentsTable)
      .set({ status: "cancelled" })
      .where(whereClause);

    if (result.rowCount === 0) {
      // Not found, already cancelled, or not in the user's scope
      res.status(403).json({ error: "Not authorized to cancel this appointment." });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Screenings ────────────────────────────────────────────────────────────────

// GET /api/data/screenings
router.get("/screenings", requireAuthLive, async (req, res) => {
  try {
    const user = req.user!;
    // Patients see all screenings where they are the patient (patientId = their userId),
    // including records a staff member created for them. Staff see all records for their hospital.
    const whereClause =
      user.role === "patient" || !user.hospitalId
        ? eq(screeningsTable.patientId, user.userId)
        : eq(screeningsTable.hospitalId, user.hospitalId);

    const rows = await db
      .select()
      .from(screeningsTable)
      .where(whereClause)
      .orderBy(screeningsTable.createdAt);

    res.json(
      rows.map((s) => ({
        id: s.id,
        patientId: s.patientId,
        date: s.date,
        durationSeconds: s.durationSeconds,
        results: s.results,
        leftEarOutcome: s.leftEarOutcome,
        rightEarOutcome: s.rightEarOutcome,
        overallRecommendation: s.overallRecommendation,
        deviceType: s.deviceType,
        disclaimer: s.disclaimer,
        hospitalId: s.hospitalId,
        createdAt: s.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/data/screenings
router.post("/screenings", requireAuthLive, async (req, res) => {
  try {
    const user = req.user!;
    const body = req.body as {
      id?: string;
      patientId: string;
      date: string;
      durationSeconds: number;
      results: unknown;
      leftEarOutcome: string;
      rightEarOutcome: string;
      overallRecommendation: string;
      deviceType: string;
      disclaimer?: string;
      hospitalId?: string;
      createdAt?: string;
    };

    const id = body.id ?? (Date.now().toString() + Math.random().toString(36).substr(2, 9));

    // Upsert: skip if already synced
    const [existing] = await db
      .select()
      .from(screeningsTable)
      .where(eq(screeningsTable.id, id))
      .limit(1);
    if (existing) {
      res.json({ id, synced: true });
      return;
    }

    // Same hospital-association logic as appointments.
    let recordHospitalId: string | null;
    if (user.hospitalId) {
      recordHospitalId = user.hospitalId;
    } else if (body.hospitalId) {
      const [hosp] = await db
        .select({ id: hospitalsTable.id })
        .from(hospitalsTable)
        .where(and(eq(hospitalsTable.id, body.hospitalId), eq(hospitalsTable.isActive, true)))
        .limit(1);
      if (!hosp) {
        res.status(400).json({ error: "Invalid or inactive hospital." });
        return;
      }
      recordHospitalId = body.hospitalId;
    } else {
      // Reject unscoped patient screenings — same rule as appointments.
      res.status(400).json({ error: "A valid active hospital is required for patient screenings." });
      return;
    }

    // patientId: derived server-side for patients.
    // Staff must supply a patientId that maps to a real, active patient.
    let patientId: string;
    if (user.role === 'patient') {
      patientId = user.userId;
    } else {
      if (!body.patientId) {
        res.status(400).json({ error: "patientId is required for staff-created screenings." });
        return;
      }
      const [targetPatient] = await db
        .select({ id: usersTable.id })
        .from(usersTable)
        .where(and(eq(usersTable.id, body.patientId), eq(usersTable.role, 'patient'), eq(usersTable.isActive, true)))
        .limit(1);
      if (!targetPatient) {
        res.status(400).json({ error: "Patient not found or not eligible." });
        return;
      }
      patientId = body.patientId;
    }

    const [row] = await db
      .insert(screeningsTable)
      .values({
        id,
        userId: user.userId,
        patientId,
        hospitalId: recordHospitalId,
        date: body.date,
        durationSeconds: body.durationSeconds,
        results: body.results as Record<string, unknown>[],
        leftEarOutcome: body.leftEarOutcome,
        rightEarOutcome: body.rightEarOutcome,
        overallRecommendation: body.overallRecommendation,
        deviceType: body.deviceType,
        disclaimer: body.disclaimer ?? "",
        createdAt: body.createdAt ? new Date(body.createdAt) : new Date(),
      })
      .returning();

    res.status(201).json({ id: row.id, synced: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/data/profile  (patient profile update)
router.patch("/profile", requireAuthLive, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const patch = req.body as Partial<{
      firstName: string;
      lastName: string;
      phone: string;
      dateOfBirth: string;
      gender: string;
    }>;

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);

    if (!user || user.role !== "patient" || !user.patientData) {
      res.status(403).json({ error: "Profile update is only available for patient accounts." });
      return;
    }

    const current = user.patientData as Record<string, unknown>;
    const updated = { ...current, ...patch };

    await db
      .update(usersTable)
      .set({ patientData: updated })
      .where(eq(usersTable.id, userId));

    res.json({ patient: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
