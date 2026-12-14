import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { readState, writeState } from "@/lib/state-repo";
import { MAX_STATE_BYTES, StateSchema } from "@/lib/state";
import { json, sameOrigin, unauthorized } from "@/lib/http";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  return json(await readState(user));
}

const PutBody = z.object({ data: StateSchema, baseVersion: z.number().int().min(0) });

export async function PUT(req: Request) {
  if (!sameOrigin(req)) return json({ error: "bad origin" }, 403);
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const text = await req.text();
  if (text.length > MAX_STATE_BYTES) return json({ error: "too large" }, 413);
  let body;
  try {
    body = PutBody.parse(JSON.parse(text));
  } catch {
    return json({ error: "invalid state" }, 400);
  }
  const result = await writeState(user, body.data, body.baseVersion);
  return result.ok ? json(result.state) : json({ error: "conflict", current: result.current }, 409);
}
