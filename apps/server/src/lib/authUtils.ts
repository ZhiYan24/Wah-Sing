import jwt from "jsonwebtoken";

import { auth } from "./auth.ts";

const PROVIDER_ID = "google";

export async function getJwtPayloadFromHeaders(headers?: Headers): Promise<jwt.JwtPayload | null> {
  const accounts = await auth.api.listUserAccounts({ headers });
  const account = accounts.find((candidate) => candidate.providerId === PROVIDER_ID);
  if (!account) {
    return null;
  }
  return { sub: account.accountId };
}
