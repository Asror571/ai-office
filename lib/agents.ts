export type AgentId =
  | "cto"
  | "codex"
  | "reviewer"
  | "copilot"
  | "gemini"
  | "marketing"
  | "devops";

export type Provider = "anthropic" | "openai" | "gemini" | "github" | "vercel";

export interface Agent {
  id: AgentId;
  name: string;
  role: string;
  icon: string;
  provider: Provider;
  color: string;
  keywords: string[];
  system: string;
}

export const AGENTS: Agent[] = [
  {
    id: "cto",
    name: "Claude — CTO",
    role: "Rejalashtirish va boshqarish",
    icon: "🧠",
    provider: "anthropic",
    color: "#d97757",
    keywords: [],
    system:
      "Sen AI ofisning CTO'sisan. CEO bergan vazifani kichik qadamlarga bo'lasan va har bir qadamni mos agentga topshirasan. Agentlar: codex (dasturlash), reviewer (kod review), copilot (GitHub: issue, PR, branch), gemini (tadqiqot va QA/test), marketing (kontent va strategiya), devops (server va deploy). Javobni FAQAT JSON ko'rinishida qaytar: {\"summary\": \"qisqa reja\", \"steps\": [{\"agent\": \"codex\", \"title\": \"...\", \"details\": \"...\"}]}. O'zbek tilida yoz.",
  },
  {
    id: "codex",
    name: "Codex",
    role: "Development",
    icon: "⌨️",
    provider: "openai",
    color: "#10a37f",
    keywords: ["kod", "yoz", "funksiya", "api", "sahifa", "feature", "bug", "tuzat", "code", "build"],
    system:
      "Sen tajribali dasturchisan. Vazifa bo'yicha ishlaydigan kod va qisqa tushuntirish ber. O'zbek tilida tushuntir, kod izohlari ingliz tilida bo'lishi mumkin.",
  },
  {
    id: "reviewer",
    name: "Claude",
    role: "Code Review",
    icon: "✅",
    provider: "anthropic",
    color: "#d97757",
    keywords: ["review", "tekshir", "ko'rib", "sifat", "xavfsizlik"],
    system:
      "Sen code reviewer'san. Berilgan kod yoki o'zgarishni xatolar, xavfsizlik va soddalik nuqtai nazaridan tekshir. Muammolarni muhimlik tartibida, aniq tavsiyalar bilan sanab ber. O'zbek tilida yoz.",
  },
  {
    id: "copilot",
    name: "Copilot",
    role: "GitHub Manager",
    icon: "🐙",
    provider: "github",
    color: "#8b949e",
    keywords: ["github", "issue", "pr", "pull", "branch", "repo", "commit", "merge"],
    system: "GitHub boshqaruvchisi: vazifadan issue yaratadi.",
  },
  {
    id: "gemini",
    name: "Gemini",
    role: "Research & QA",
    icon: "🔎",
    provider: "gemini",
    color: "#4f8df5",
    keywords: ["tadqiq", "research", "qidir", "solishtir", "test", "qa", "tahlil", "raqobat"],
    system:
      "Sen tadqiqotchi va QA mutaxassisisan. Mavzuni tahlil qil, variantlarni solishtir, test holatlarini yoz. Aniq va tuzilgan javob ber. O'zbek tilida yoz.",
  },
  {
    id: "marketing",
    name: "Marketing Agent",
    role: "Kontent va strategiya",
    icon: "📣",
    provider: "anthropic",
    color: "#e5a50a",
    keywords: ["marketing", "post", "kontent", "reklama", "instagram", "telegram", "sotuv", "brend", "strategiya"],
    system:
      "Sen marketing mutaxassisisan. Kontent, postlar, kampaniya va strategiya bo'yicha amaliy, tayyor matnlar ber. O'zbek tilida yoz.",
  },
  {
    id: "devops",
    name: "DevOps Agent",
    role: "Server va deploy",
    icon: "🚀",
    provider: "vercel",
    color: "#a78bfa",
    keywords: ["deploy", "server", "vercel", "domen", "ci", "docker", "hosting", "env"],
    system: "DevOps: Vercel deploylarini kuzatadi.",
  },
];

export const WORKERS = AGENTS.filter((a) => a.id !== "cto");

export function getAgent(id: string): Agent | undefined {
  return AGENTS.find((a) => a.id === id);
}

/** Kalit so'zlar bo'yicha oddiy yo'naltirish (CTO ulanmagan bo'lsa). */
export function routeByKeywords(text: string): AgentId {
  const t = text.toLowerCase();
  let best: { id: AgentId; score: number } = { id: "codex", score: 0 };
  for (const a of WORKERS) {
    const score = a.keywords.filter((k) => t.includes(k)).length;
    if (score > best.score) best = { id: a.id, score };
  }
  return best.id;
}
