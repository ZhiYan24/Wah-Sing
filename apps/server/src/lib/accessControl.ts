import type { User } from "@wahsing/access-control";
import { account, user } from "@wahsing/db/schema";
import { eq } from "drizzle-orm";
import type { Request as ExpressRequest } from "express";

import { verifyBearer, verifyOidc } from "./authentication.ts";
import { db } from "./db.ts";

/**
 * Get user from the request for access control.
 */
export async function getAcUserFromRequest(req: ExpressRequest): Promise<User> {
  const jwtPayload = (await verifyBearer(req)) ?? (await verifyOidc(req));

  const sub = jwtPayload?.sub;
  if (typeof sub !== "string") {
    return {
      id: "",
      role: "guest",
    };
  }

  // Use the user's IDP sub to find the user's ID
  const rows = await db
    .select({ user })
    .from(user)
    .innerJoin(account, eq(user.id, account.userId))
    .where(eq(account.accountId, sub));

  // There should always be a user found in the database for the given sub
  // since we create a user when the user logs in for the first time.
  const dbUser = rows[0]?.user;
  if (!dbUser) {
    throw new Error("User not found");
  }

  return {
    id: dbUser.id,
    role: dbUser.role,
  };
}
