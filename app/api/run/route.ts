import { NextResponse } from "next/server";
import { getAgent } from "@/lib/agents";
import { runAgent } from "@/lib/providers";
import { isAuthed } from "@/lib/auth";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "Kirish kerak" }, { status: 401 });
  const { agentId, title, details } = await req.json();
  const agent = getAgent(agentId);
  if (!agent || !title) return NextResponse.json({ error: "Noto'g'ri so'rov" }, { status: 400 });
  try {
    return NextResponse.json(await runAgent(agent, String(title), String(details || "")));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
