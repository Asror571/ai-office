import "server-only";
import { Agent } from "./agents";

export interface RunResult {
  output: string;
  live: boolean; // true = real API, false = demo rejim
  link?: string;
}

const env = (k: string) => process.env[k]?.trim() || "";

export function providerStatus() {
  return {
    anthropic: !!env("ANTHROPIC_API_KEY"),
    openai: !!env("OPENAI_API_KEY"),
    gemini: !!env("GEMINI_API_KEY"),
    github: !!env("GITHUB_TOKEN") && !!env("GITHUB_REPO"),
    vercel: !!env("VERCEL_TOKEN"),
  };
}

async function anthropic(system: string, prompt: string): Promise<string> {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": env("ANTHROPIC_API_KEY"),
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: env("ANTHROPIC_MODEL") || "claude-sonnet-5-5",
      max_tokens: 4096,
      system,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message || `Anthropic xatosi ${r.status}`);
  return (j.content || [])
    .filter((b: { type: string }) => b.type === "text")
    .map((b: { text: string }) => b.text)
    .join("\n");
}

async function openai(system: string, prompt: string): Promise<string> {
  const r = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env("OPENAI_API_KEY")}`,
    },
    body: JSON.stringify({
      model: env("OPENAI_MODEL") || "gpt-5",
      instructions: system,
      input: prompt,
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message || `OpenAI xatosi ${r.status}`);
  if (typeof j.output_text === "string") return j.output_text;
  return (j.output || [])
    .flatMap((o: { content?: { text?: string }[] }) => o.content || [])
    .map((c: { text?: string }) => c.text || "")
    .join("\n");
}

async function gemini(system: string, prompt: string): Promise<string> {
  const model = env("GEMINI_MODEL") || "gemini-2.5-flash";
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env("GEMINI_API_KEY") },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    }
  );
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message || `Gemini xatosi ${r.status}`);
  return (j.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("\n");
}

async function githubIssue(title: string, body: string): Promise<RunResult> {
  const r = await fetch(`https://api.github.com/repos/${env("GITHUB_REPO")}/issues`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env("GITHUB_TOKEN")}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
    },
    body: JSON.stringify({ title, body: `${body}\n\n_AI Office orqali yaratildi_` }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.message || `GitHub xatosi ${r.status}`);
  return { output: `Issue #${j.number} yaratildi: ${j.title}`, live: true, link: j.html_url };
}

async function vercelDeployments(): Promise<RunResult> {
  const r = await fetch("https://api.vercel.com/v6/deployments?limit=5", {
    headers: { authorization: `Bearer ${env("VERCEL_TOKEN")}` },
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message || `Vercel xatosi ${r.status}`);
  const lines = (j.deployments || []).map(
    (d: { name: string; state: string; url: string; created: number }) =>
      `• ${d.name} — ${d.state} — https://${d.url} (${new Date(d.created).toLocaleString("uz-UZ")})`
  );
  return { output: `Oxirgi deploylar:\n${lines.join("\n") || "Deploy topilmadi"}`, live: true };
}

function demo(agent: Agent, title: string): RunResult {
  return {
    live: false,
    output: `[Demo rejim] ${agent.name} (${agent.role}) "${title}" vazifasini qabul qildi.\nReal javob olish uchun Vercel'da ${keyName(agent)} kalitini qo'shing.`,
  };
}

function keyName(agent: Agent) {
  return {
    anthropic: "ANTHROPIC_API_KEY",
    openai: "OPENAI_API_KEY",
    gemini: "GEMINI_API_KEY",
    github: "GITHUB_TOKEN va GITHUB_REPO",
    vercel: "VERCEL_TOKEN",
  }[agent.provider];
}

export async function runAgent(agent: Agent, title: string, details: string): Promise<RunResult> {
  const s = providerStatus();
  const prompt = details ? `${title}\n\n${details}` : title;
  if (!s[agent.provider]) return demo(agent, title);
  switch (agent.provider) {
    case "anthropic":
      return { output: await anthropic(agent.system, prompt), live: true };
    case "openai":
      return { output: await openai(agent.system, prompt), live: true };
    case "gemini":
      return { output: await gemini(agent.system, prompt), live: true };
    case "github":
      return githubIssue(title, details);
    case "vercel":
      return vercelDeployments();
  }
}

export async function ctoPlan(system: string, task: string) {
  if (!providerStatus().anthropic) return null;
  const text = await anthropic(system, task);
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return { summary: text, steps: [] };
  return JSON.parse(m[0]) as { summary: string; steps: { agent: string; title: string; details: string }[] };
}
