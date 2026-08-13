/**
 * Programmatic schema migration — safe to run on every server start.
 * Uses drizzle-orm's built-in migrator (no drizzle-kit at runtime).
 *
 * Migration SQL files are copied into the API server's dist/ at build time,
 * so this module references them at `./drizzle/` relative to the bundle.
 */
import { migrate } from "drizzle-orm/node-postgres/migrator";
import path from "path";
import { db } from "./index";

export async function runMigrations(migrationsFolder: string): Promise<void> {
  await migrate(db, { migrationsFolder });
}
