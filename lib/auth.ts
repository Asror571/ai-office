import "server-only";
import { cookies } from "next/headers";
import { createHash } from "crypto";

export const COOKIE = "office_session";

export function token() {
  const pw = process.env.OFFICE_PASSWORD || "";
  return createHash("sha256").update(`ai-office:${pw}`).digest("hex");
}

export async function isAuthed() {
  if (!process.env.OFFICE_PASSWORD) return true;
  const c = (await cookies()).get(COOKIE)?.value;
  return c === token();
}
