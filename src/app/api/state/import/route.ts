import { getCurrentUser } from "@/lib/session";
import { replaceState } from "@/lib/state-repo";
import { MAX_STATE_BYTES, stateFromImport } from "@/lib/state";
import { json, sameOrigin, unauthorized } from "@/lib/http";

// Replaces the stored state with an uploaded progress file (the JSON exported
// from the claude.ai hub, or a backup downloaded from /api/export).
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "bad origin" }, 403);
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const text = await req.text();
  if (text.length > MAX_STATE_BYTES) return json({ error: "too large" }, 413);
  let state;
  try {
    state = stateFromImport(JSON.parse(text));
  } catch {
    return json({ error: "not a valid progress file" }, 400);
  }
  return json(await replaceState(user, state));
}
