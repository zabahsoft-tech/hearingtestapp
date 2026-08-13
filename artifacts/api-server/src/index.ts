import app from "./app";
import { logger } from "./lib/logger";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import path from "path";
import { db, usersTable, runMigrations } from "@workspace/db";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function seedSuperAdmin(): Promise<void> {
  const initialPassword = process.env.SUPER_ADMIN_PASSWORD;
  if (!initialPassword) {
    logger.warn(
      "SUPER_ADMIN_PASSWORD is not set — skipping super-admin seed. " +
        "Set the environment variable and restart to create the initial admin account.",
    );
    return;
  }

  try {
    const [existing] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, "superadmin@hearcare.com"))
      .limit(1);

    if (!existing) {
      const hash = await bcrypt.hash(initialPassword, 10);
      await db.insert(usersTable).values({
        id: "superadmin",
        email: "superadmin@hearcare.com",
        name: "Super Admin",
        role: "super_admin",
        hospitalId: null,
        isActive: true,
        requiresPasswordChange: false,
        passwordHash: hash,
        createdAt: new Date(),
      });
      logger.info("Super admin seeded");
    }
  } catch (err) {
    logger.error({ err }, "Failed to seed super admin");
  }
}

// Run schema migrations before accepting any traffic.
// Migration SQL files are copied to dist/drizzle/ at build time.
try {
  const migrationsFolder = path.join(
    path.dirname(new URL(import.meta.url).pathname),
    "./drizzle",
  );
  await runMigrations(migrationsFolder);
  logger.info("Database migrations applied");
} catch (err) {
  logger.error({ err }, "Database migration failed — aborting startup");
  process.exit(1);
}

app.listen(port, async (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  await seedSuperAdmin();
});
