import { NextResponse } from "next/server";
import { handler, parseBody } from "@/lib/api";
import { requireRole } from "@/lib/auth/guard";
import { auditContext } from "@/server/services/audit.service";
import { admissionSheet, returnToStay } from "@/server/services/ipd.service";
import { returnToStaySchema } from "@/server/validators/ipd";

export const dynamic = "force-dynamic";

/** Re-open a discharged stay by mistake: cancels the discharge invoice & puts patient back in bed. */
export const POST = handler(async (req, ctx) => {
  const actor = await requireRole(req, "RECEPTIONIST", "ADMIN", "INSURANCE_DESK");
  const { id } = await ctx.params;
  const input = await parseBody(req, returnToStaySchema);
  const result = await returnToStay(actor, id, input, auditContext(req));
  return NextResponse.json({ ...result, sheet: await admissionSheet(id) });
});
