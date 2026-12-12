import { NextResponse } from "next/server";
import { getAgent, routeByKeywords, WORKERS } from "@/lib/agents";
import { ctoPlan } from "@/lib/providers";
import { isAuthed } from "@/lib/auth";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: "Kirish kerak" }, { status: 401 });
  const { task } = await req.json();
  if (!task) return NextResponse.json({ error: "Vazifa bo'sh" }, { status: 400 });
  try {
    const plan = await ctoPlan(getAgent("cto")!.system, String(task));
    if (plan) {
      const valid = new Set(WORKERS.map((w) => w.id as string));
      plan.steps = plan.steps.filter((s) => valid.has(s.agent));
      return NextResponse.json({ ...plan, live: true });
    }
    // Demo rejim: kalit so'zlar bo'yicha bitta agentga yo'naltiramiz
    const agent = routeByKeywords(String(task));
    return NextResponse.json({
      live: false,
      summary: "[Demo] CTO ulanmagan — vazifa kalit so'zlar bo'yicha yo'naltirildi.",
      steps: [{ agent, title: String(task), details: "" }],
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
