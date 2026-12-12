import { NextResponse } from "next/server";
import { providerStatus } from "@/lib/providers";
import { isAuthed } from "@/lib/auth";

export async function GET() {
  const authed = await isAuthed();
  return NextResponse.json({
    authed,
    passwordSet: !!process.env.OFFICE_PASSWORD,
    providers: authed ? providerStatus() : null,
  });
}
