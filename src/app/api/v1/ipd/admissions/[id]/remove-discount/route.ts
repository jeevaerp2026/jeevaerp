import { NextResponse } from "next/server";
import { handler } from "@/lib/api";
import { requireRole } from "@/lib/auth/guard";
import { auditContext } from "@/server/services/audit.service";
import { admissionSheet, removeStayDiscount } from "@/server/services/ipd.service";

export const dynamic = "force-dynamic";

/** Remove the services discount (set ₹0) on a discharged stay and re-issue its IPD invoice. */
export const POST = handler(async (req, ctx) => {
  const actor = await requireRole(req, "RECEPTIONIST", "ADMIN", "INSURANCE_DESK");
  const { id } = await ctx.params;
  await removeStayDiscount(actor, id, auditContext(req));
  return NextResponse.json(await admissionSheet(id));
});
