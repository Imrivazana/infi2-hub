import { getCurrentUser } from "@/lib/session";
import { readState } from "@/lib/state-repo";
import { toExportFile } from "@/lib/state";
import { unauthorized } from "@/lib/http";

// Downloads a backup of the study state in the same format the import accepts.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const s = await readState(user);
  const file = toExportFile(s.data ?? {}, s.version, s.updatedAt ? new Date(s.updatedAt) : new Date());
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(file, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="infi2-progress-${day}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
