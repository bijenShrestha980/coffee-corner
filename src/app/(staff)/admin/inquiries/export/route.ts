import { requirePermission } from "@/auth/staff";
import { exportInquiries } from "@/server/admin/inquiries";
import { readQuery } from "@/server/admin/query";
import { AppError } from "@/server/errors";

/** Downloads the enquiries that match the filters of the list. */
export async function GET(request: Request) {
  try {
    const staff = await requirePermission("inquiries.manage");
    const query = Object.fromEntries(new URL(request.url).searchParams);
    const csv = await exportInquiries(await readQuery(Promise.resolve(query), ["q", "status", "course", "view"]), staff);
    const day = new Date().toISOString().slice(0, 10);
    return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="enquiries-${day}.csv"`, "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof AppError) return new Response(error.message, { status: error.status });
    console.error("Export failed:", error);
    return new Response("Something went wrong. Please try again.", { status: 500 });
  }
}
