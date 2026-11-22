import { currentUser } from "@/lib/auth/session";
import { jsonError } from "@/lib/http";
import { exportRows, toCsv } from "@/lib/admin/metrics";

export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "admin") return jsonError("Forbidden.", 403);
  const csv = toCsv(await exportRows());
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="prototalent-pilot-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
