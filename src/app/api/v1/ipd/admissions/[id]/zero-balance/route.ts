import { NextResponse } from "next/server";
import { handler, parseBody } from "@/lib/api";
import { requireRole } from "@/lib/auth/guard";
import { auditContext } from "@/server/services/audit.service";
import { admissionSheet, settleStayBalanceZero } from "@/server/services/ipd.service";
import { zeroBalanceSchema } from "@/server/validators/ipd";

export const dynamic = "force-dynamic";

/** Settle all unpaid stay/counter balances to ₹0.00 (with date control to protect Day Close). */
export const POST = handler(async (req, ctx) => {
  const actor = await requireRole(req, "RECEPTIONIST", "ADMIN", "INSURANCE_DESK");
  const { id } = await ctx.params;
  const input = await parseBody(req, zeroBalanceSchema);
  const result = await settleStayBalanceZero(actor, id, input, auditContext(req));
  return NextResponse.json({ ...result, sheet: await admissionSheet(id) });
});
