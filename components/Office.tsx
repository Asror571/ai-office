"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AGENTS, AgentId, WORKERS, getAgent } from "@/lib/agents";

type Status = "todo" | "doing" | "review" | "done";
interface Task {
  id: string;
  agent: AgentId;
  title: string;
  details: string;
  status: Status;
  output?: string;
  link?: string;
  live?: boolean;
  error?: string;
  createdAt: number;
}
interface Log { at: number; text: string }
type Providers = Record<"anthropic" | "openai" | "gemini" | "github" | "vercel", boolean>;

const COLS: { id: Status; title: string }[] = [
  { id: "todo", title: "Navbatda" },
  { id: "doing", title: "Jarayonda" },
  { id: "review", title: "Ko'rib chiqish" },
  { id: "done", title: "Bajarildi" },
];
const PROVIDER_LABEL: Record<keyof Providers, string> = {
  anthropic: "Claude",
  openai: "Codex (OpenAI)",
  gemini: "Gemini",
  github: "GitHub",
  vercel: "Vercel",
};
const STORE = "ai-office-v1";
const uid = () => Math.random().toString(36).slice(2, 10);

export default function Office() {
  const [auth, setAuth] = useState<{ authed: boolean; providers: Providers | null } | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<AgentId | null>(null);
  const [cmd, setCmd] = useState("");
  const [planning, setPlanning] = useState(false);
  const [plan, setPlan] = useState<{ summary: string; live: boolean } | null>(null);
  const [running, setRunning] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Task | null>(null);
  const [err, setErr] = useState("");

  const loadStatus = useCallback(() => {
    fetch("/api/status").then((r) => r.json()).then(setAuth).catch(() => setErr("Server bilan aloqa yo'q"));
  }, []);

  useEffect(() => {
    loadStatus();
    try {
      const s = JSON.parse(localStorage.getItem(STORE) || "{}");
      setTasks(s.tasks || []);
      setLogs(s.logs || []);
    } catch {}
    setLoaded(true);
  }, [loadStatus]);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORE, JSON.stringify({ tasks, logs: logs.slice(0, 200) }));
  }, [tasks, logs, loaded]);

  const log = (text: string) => setLogs((l) => [{ at: Date.now(), text }, ...l]);
  const patch = (id: string, p: Partial<Task>) =>
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));

  const addTask = (agent: AgentId, title: string, details = "") => {
    const t: Task = { id: uid(), agent, title, details, status: "todo", createdAt: Date.now() };
    setTasks((ts) => [t, ...ts]);
    log(`📝 ${getAgent(agent)?.name}: yangi vazifa — ${title}`);
    return t;
  };

  const run = async (t: Task) => {
    setRunning((s) => new Set(s).add(t.id));
    patch(t.id, { status: "doing", error: undefined });
    log(`▶ ${getAgent(t.agent)?.name} ishni boshladi: ${t.title}`);
    try {
      const r = await fetch("/api/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ agentId: t.agent, title: t.title, details: t.details }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Xato");
      patch(t.id, { status: "review", output: j.output, link: j.link, live: j.live });
      log(`✔ ${getAgent(t.agent)?.name} tugatdi: ${t.title}${j.live ? "" : " (demo)"}`);
    } catch (e) {
      patch(t.id, { status: "todo", error: (e as Error).message });
      log(`✖ ${getAgent(t.agent)?.name}: ${(e as Error).message}`);
    } finally {
      setRunning((s) => { const n = new Set(s); n.delete(t.id); return n; });
    }
  };

  const delegate = async () => {
    const text = cmd.trim();
    if (!text) return;
    if (selected) {
      addTask(selected, text);
      setCmd("");
      return;
    }
    setPlanning(true);
    setPlan(null);
    log(`👑 CEO → CTO: ${text}`);
    try {
      const r = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ task: text }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Xato");
      setPlan({ summary: j.summary, live: j.live });
      for (const s of j.steps as { agent: AgentId; title: string; details: string }[]) {
        addTask(s.agent, s.title, s.details);
      }
      log(`🧠 CTO ${j.steps.length} ta vazifaga bo'ldi`);
      setCmd("");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setPlanning(false);
    }
  };

  const sendToReview = (t: Task) => {
    addTask("reviewer", `Review: ${t.title}`, `Quyidagi natijani tekshir:\n\n${t.output || ""}`);
    patch(t.id, { status: "done" });
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const t of tasks) if (t.status !== "done") c[t.agent] = (c[t.agent] || 0) + 1;
    return c;
  }, [tasks]);

  const visible = selected ? tasks.filter((t) => t.agent === selected) : tasks;

  if (!auth) return <div className="wrap muted">Yuklanmoqda… {err && <span className="err">{err}</span>}</div>;
  if (!auth.authed) return <Login onDone={loadStatus} />;

  const isLive = (id: AgentId) => !!auth.providers?.[getAgent(id)!.provider];
  const Node = ({ id }: { id: AgentId }) => {
    const a = getAgent(id)!;
    return (
      <div
        className={`node click ${selected === id ? "sel" : ""}`}
        onClick={() => setSelected(selected === id ? null : id)}
        title={isLive(id) ? "Real API ulangan" : "Demo rejim — API kaliti yo'q"}
      >
        <span className="mode"><span className={`dot ${isLive(id) ? "on" : "off"}`} /></span>
        {counts[id] ? <span className="badge">{counts[id]}</span> : null}
        <div className="ic">{a.icon}</div>
        <b>{a.name}</b>
        <small>{a.role}</small>
      </div>
    );
  };

  return (
    <div className="wrap">
      <div className="top">
        <div>
          <h1>🏢 AI Office</h1>
          <div className="muted">Barcha AI agentlaring bir joyda</div>
        </div>
        <div className="status">
          {auth.providers &&
            (Object.keys(PROVIDER_LABEL) as (keyof Providers)[]).map((p) => (
              <span key={p}><span className={`dot ${auth.providers![p] ? "on" : "off"}`} />{PROVIDER_LABEL[p]}</span>
            ))}
        </div>
      </div>

      <div className="layout">
        <div>
          <div className="panel">
            <h2>Tashkiliy tuzilma</h2>
            <div className="org">
              <div className="node"><div className="ic">👑</div><b>CEO — Sen</b></div>
              <div className="arrow">↓</div>
              <Node id="cto" />
              <div className="arrow">↓</div>
              <div className="grid2">
                {WORKERS.map((a) => <Node key={a.id} id={a.id} />)}
              </div>
            </div>

            <div className="cmd">
              <h2 style={{ marginBottom: 0 }}>
                {selected ? `${getAgent(selected)!.name}ga to'g'ridan-to'g'ri vazifa` : "CTO'ga vazifa ber"}
              </h2>
              <textarea
                placeholder={selected ? "Vazifa matni…" : "Masalan: Do'konim uchun landing sahifa qil va Instagram uchun 3 ta post yoz"}
                value={cmd}
                onChange={(e) => setCmd(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) delegate(); }}
              />
              <div className="row">
                <button className="primary" onClick={delegate} disabled={planning || !cmd.trim()}>
                  {planning ? <span className="spin">⟳</span> : selected ? "Vazifa qo'shish" : "Rejalashtir"}
                </button>
                {selected && <button className="ghost" onClick={() => setSelected(null)}>CTO orqali</button>}
              </div>
              {err && <div className="err" onClick={() => setErr("")}>{err}</div>}
              {plan && <div className="plan"><b>CTO rejasi:</b> {plan.summary}</div>}
            </div>

            <div className="log">
              <h2>Faoliyat</h2>
              {logs.length === 0 && <div className="muted">Hali hech narsa yo'q</div>}
              {logs.slice(0, 50).map((l, i) => (
                <div key={i}><span className="muted">{new Date(l.at).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}</span> {l.text}</div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
            <div className="muted">
              {selected ? <>Filtr: <b>{getAgent(selected)!.name}</b></> : "Barcha vazifalar"}
            </div>
            <div className="row">
              <button className="small" disabled={!visible.some((t) => t.status === "todo")}
                onClick={() => visible.filter((t) => t.status === "todo" && !running.has(t.id)).forEach(run)}>
                ▶ Navbatdagilarni ishga tushir
              </button>
              <button className="small ghost" onClick={() => { if (confirm("Bajarilganlar o'chirilsinmi?")) setTasks((ts) => ts.filter((t) => t.status !== "done")); }}>
                Bajarilganlarni tozalash
              </button>
            </div>
          </div>
          <div className="board">
            {COLS.map((c) => {
              const list = visible.filter((t) => t.status === c.id);
              return (
                <div className="col" key={c.id}>
                  <h3><span>{c.title}</span><span>{list.length}</span></h3>
                  {list.map((t) => {
                    const a = getAgent(t.agent)!;
                    const busy = running.has(t.id);
                    return (
                      <div className="task" key={t.id} style={{ borderLeftColor: a.color }} onClick={() => setOpen(t)}>
                        <div className="who">{a.icon} {a.name} · {a.role}</div>
                        <div className="t">{t.title}</div>
                        {t.error && <div className="err">{t.error}</div>}
                        <div className="acts" onClick={(e) => e.stopPropagation()}>
                          {t.status === "todo" && <button className="small" onClick={() => run(t)}>▶ Boshlash</button>}
                          {busy && <span className="muted"><span className="spin">⟳</span> ishlayapti…</span>}
                          {t.status === "review" && (
                            <>
                              <button className="small" onClick={() => patch(t.id, { status: "done" })}>✓ Qabul</button>
                              {t.agent !== "reviewer" && <button className="small" onClick={() => sendToReview(t)}>Review'ga</button>}
                              <button className="small" onClick={() => run(t)}>↻</button>
                            </>
                          )}
                          {!busy && <button className="small ghost" onClick={() => setTasks((ts) => ts.filter((x) => x.id !== t.id))}>✕</button>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {open && (() => {
        const t = tasks.find((x) => x.id === open.id) || open;
        const a = getAgent(t.agent)!;
        return (
          <div className="modal-bg" onClick={() => setOpen(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <div className="muted">{a.icon} {a.name} · {a.role}</div>
                <button className="small ghost" onClick={() => setOpen(null)}>✕</button>
              </div>
              <h3 style={{ margin: "8px 0" }}>{t.title}</h3>
              <label className="muted">Agent</label>
              <select value={t.agent} onChange={(e) => patch(t.id, { agent: e.target.value as AgentId })} disabled={t.status !== "todo"}>
                {AGENTS.filter((x) => x.id !== "cto").map((x) => <option key={x.id} value={x.id}>{x.name} — {x.role}</option>)}
              </select>
              <label className="muted" style={{ display: "block", marginTop: 10 }}>Tafsilotlar</label>
              <textarea value={t.details} onChange={(e) => patch(t.id, { details: e.target.value })} disabled={t.status !== "todo"} />
              {t.output && (
                <>
                  <h3 style={{ margin: "14px 0 6px" }}>Natija {t.live === false && <span className="muted">(demo)</span>}</h3>
                  {t.link && <p><a href={t.link} target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>{t.link}</a></p>}
                  <pre>{t.output}</pre>
                  <button className="small" onClick={() => navigator.clipboard.writeText(t.output || "")}>Nusxa olish</button>
                </>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const submit = async () => {
    const r = await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    if (r.ok) onDone();
    else setErr("Parol noto'g'ri");
  };
  return (
    <div className="login panel">
      <h1>🏢 AI Office</h1>
      <div className="muted">Ofisga kirish uchun parolni kiriting</div>
      <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} autoFocus />
      <button className="primary" onClick={submit}>Kirish</button>
      {err && <div className="err">{err}</div>}
    </div>
  );
}
