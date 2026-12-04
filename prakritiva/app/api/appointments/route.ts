import { NextResponse } from "next/server";
import { appointmentSchema } from "@/lib/validation";

/**
 * Stub endpoint: validates the request server-side.
 * Replace the TODO with your CMS / CRM / email / database integration.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  const parsed = appointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Validation failed" }, { status: 422 });
  }
  // TODO: persist parsed.data (avoid logging personal data in production).
  return NextResponse.json({ ok: true });
}
