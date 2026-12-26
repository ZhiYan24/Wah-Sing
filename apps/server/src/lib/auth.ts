import type { Role } from "@wahsing/access-control";
import * as schema from "@wahsing/db/schema";
import type { Session, User } from "better-auth";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { customSession } from "better-auth/plugins";

import { env } from "../env.ts";
import { getRoleFromJwt } from "./accessControl.ts";
import { getJwtPayloadFromHeaders } from "./authUtils.ts";
import { db } from "./db.ts";

/**
 * Custom session type.
 *
 * Used by the web client via the `useSession` hook.
 * Used by the server via
 */
interface Auth {
  session: Session;
  user: User & { role: Role };
}

// https://www.better-auth.com/docs/installation#create-a-better-auth-instance
export const auth = betterAuth({
  baseURL: env.SERVER_URL,
  trustedOrigins: [env.BETTER_AUTH_URL],
  database: drizzleAdapter(db, { schema, provider: "pg" }),
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },

  plugins: [
    // Reference: https://better-auth.com/docs/concepts/session-management#customizing-session-response
    customSession(async ({ user, session }, ctx): Promise<Auth> => {
      const jwtPayload = await getJwtPayloadFromHeaders(ctx.headers);
      return {
        session,
        user: { ...user, role: jwtPayload ? getRoleFromJwt(jwtPayload) : "user" },
      };
    }),
  ],
});
