import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db, schema } from "@/db";
import { auth, CALENDAR_SCOPE } from "@/lib/auth";
import { getCurrentUser, isE2EUser } from "@/lib/session";
import { SHIFT_TITLE, type ShiftEvent } from "@/lib/shifts";
import { json, unauthorized } from "@/lib/http";

// Returns only the shift events around today from the primary Google Calendar,
// so the hub can pick the day type. Other events never leave the server.
//   { status: "ok", events } | { status: "reconnect" } | { status: "error" }
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (isE2EUser(user)) return json({ status: "ok", events: [] });

  const [acct] = await db
    .select({ id: schema.account.id, scope: schema.account.scope })
    .from(schema.account)
    .where(and(eq(schema.account.userId, user.id), eq(schema.account.providerId, "google")))
    .limit(1);
  if (!acct || !(acct.scope ?? "").includes(CALENDAR_SCOPE)) return json({ status: "reconnect" });

  let accessToken: string | undefined;
  try {
    const t = await auth.api.getAccessToken({
      body: { accountId: acct.id, userId: user.id },
      headers: await headers(),
    });
    accessToken = t.accessToken;
  } catch {
    // Refresh token expired or revoked (Google expires them after 7 days while
    // the OAuth app is in Testing mode).
    return json({ status: "reconnect" });
  }
  if (!accessToken) return json({ status: "reconnect" });

  const now = Date.now();
  const params = new URLSearchParams({
    timeMin: new Date(now - 36 * 36e5).toISOString(),
    timeMax: new Date(now + 48 * 36e5).toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "100",
    fields: "items(summary,status,start,end)",
  });
  const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (res.status === 401 || res.status === 403) return json({ status: "reconnect" });
  if (!res.ok) return json({ status: "error" }, 502);

  type GEvent = {
    summary?: string;
    status?: string;
    start?: { dateTime?: string; date?: string };
    end?: { dateTime?: string; date?: string };
  };
  const body = (await res.json()) as { items?: GEvent[] };
  const events: ShiftEvent[] = (body.items ?? [])
    .filter((e) => e.status !== "cancelled" && SHIFT_TITLE.test(e.summary ?? "") && e.start?.dateTime && e.end?.dateTime)
    .map((e) => ({ title: e.summary ?? "", start: e.start!.dateTime!, end: e.end!.dateTime! }));
  return json({ status: "ok", events });
}
