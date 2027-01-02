import path from "node:path";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { account, user } from "@wahsing/db/schema";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import jwt from "jsonwebtoken";

import { privateKeyPem } from "./keys.ts";

const migrationsFolder = path.resolve(
  fileURLToPath(new URL("../../../packages/db/drizzle", import.meta.url)),
);

const pglite = new PGlite();
export const testDb = drizzle({ client: pglite });

await migrate(testDb, { migrationsFolder });

export async function resetDb() {
  await testDb.execute(
    sql`TRUNCATE TABLE "customer_order_line", "customer_order", "menu_item_price", "menu_item", "menu_category", "session", "account", "verification", "user" RESTART IDENTITY CASCADE`,
  );
  await testDb.execute(sql`ALTER SEQUENCE customer_order_number_seq RESTART WITH 143`);
}

export async function seedUser(opts: {
  id: string;
  name: string;
  email: string;
  accountId: string;
  role?: "admin" | "user";
}) {
  const now = new Date();
  await testDb.insert(user).values({
    id: opts.id,
    name: opts.name,
    email: opts.email,
    emailVerified: true,
    role: opts.role ?? "user",
    createdAt: now,
    updatedAt: now,
  });
  await testDb.insert(account).values({
    id: `${opts.id}-account`,
    accountId: opts.accountId,
    providerId: "google",
    userId: opts.id,
    createdAt: now,
    updatedAt: now,
  });
}

export function bearerToken(opts: { sub: string }) {
  return jwt.sign({ sub: opts.sub }, privateKeyPem, {
    algorithm: "RS256",
    issuer: "https://accounts.google.com",
    audience: process.env["GOOGLE_CLIENT_ID"],
    keyid: "test-kid",
    expiresIn: "1h",
  });
}

export function authHeader(opts: { sub: string }) {
  return { Authorization: `Bearer ${bearerToken(opts)}` };
}
