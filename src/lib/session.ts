import "server-only";
import { cookies, headers } from "next/headers";
import { auth } from "./auth";
import { isAllowedEmail } from "./allowlist";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
}

const E2E_USER: CurrentUser = { id: "e2e-user", email: "e2e@example.test", name: "E2E" };

/**
 * Test-only sign-in for Playwright in CI: needs E2E_AUTH_BYPASS=1 on the server
 * and an `e2e-auth=1` cookie on the request. It can never turn on in a Vercel
 * deployment, because Vercel always sets VERCEL=1 at build and run time.
 */
export function e2eBypass(): boolean {
  return process.env.E2E_AUTH_BYPASS === "1" && process.env.VERCEL !== "1";
}

export const isE2EUser = (u: CurrentUser) => e2eBypass() && u.id === E2E_USER.id;

/** The signed-in, allowlisted user, or null. Call from Route Handlers and Server Components. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (e2eBypass() && (await cookies()).get("e2e-auth")?.value === "1") return E2E_USER;
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s || !isAllowedEmail(s.user.email)) return null;
  return { id: s.user.id, email: s.user.email, name: s.user.name };
}
