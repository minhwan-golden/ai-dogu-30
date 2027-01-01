// AI 도구함 Cloudflare Worker
// 하는 일: public/ 페이지를 보여 주고(Cloudflare가 자동으로), /api/ai 요청을 Gemini로 넘겨 답을 돌려줌
// 하루 사용 횟수는 Durable Object(무료)에 저장해서, 서버가 여러 곳에서 돌아도 정확히 셈
//
// 설정 (Cloudflare 대시보드 > Workers > ai-dogu > Settings > Variables and Secrets):
//   GEMINI_API_KEY      (Secret) 구글 AI Studio 무료 키. 절대 페이지 코드에 넣지 말 것
//   ANTHROPIC_API_KEY   (Secret) 나중에 Claude로 바꿀 때만. PROVIDER=claude 와 함께
//   PROVIDER, DAILY_LIMIT, GLOBAL_DAILY_LIMIT, MODEL, MAX_TOKENS 는 wrangler.toml [vars]에 있음

import TOOLS from "./tools.json";

const MAX_INPUT = 4000;
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
const json = (code, obj) => new Response(JSON.stringify(obj), { status: code, headers: { "content-type": "application/json; charset=utf-8" } });

// 하루 사용 횟수를 세는 곳 (사이트 전체에 하나)
export class Counter {
  constructor(state) { this.storage = state.storage; }
  async fetch(req) {
    const { op, ip, perLimit, globalLimit } = await req.json();
    const day = today();
    let c = (await this.storage.get("c")) || { day, total: 0, ips: {} };
    if (c.day !== day) c = { day, total: 0, ips: {} };
    const used = c.ips[ip] || 0;
    if (op === "take") {
      if (used >= perLimit) return Response.json({ ok: false, why: "ip" });
      if (c.total >= globalLimit) return Response.json({ ok: false, why: "global" });
      c.ips[ip] = used + 1; c.total++;
      await this.storage.put("c", c);
      return Response.json({ ok: true, left: perLimit - used - 1 });
    }
    if (op === "refund") {
      if (used > 0) { c.ips[ip] = used - 1; c.total = Math.max(0, c.total - 1); await this.storage.put("c", c); }
      return Response.json({ ok: true });
    }
    if (op === "left") return Response.json({ ok: true, left: Math.max(0, perLimit - used) });
    return Response.json({ ok: true, day: c.day, total: c.total });
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/api/ai" && req.method === "POST") return handleAi(req, env);
    if (url.pathname === "/api/health") return counter(env, { op: "peek" }).then((r) => json(200, { ok: true, day: r.day, total: r.total }));
    if (url.pathname === "/api/left") {
      const ip = req.headers.get("cf-connecting-ip") || "unknown";
      return counter(env, { op: "left", ip, perLimit: parseInt(env.DAILY_LIMIT || "10", 10) }).then((r) => json(200, { left: r.left }));
    }
    return env.ASSETS.fetch(req); // 나머지는 public/ 파일
  },
};

async function counter(env, body) {
  const stub = env.COUNTER.get(env.COUNTER.idFromName("site"));
  const r = await stub.fetch("https://counter/", { method: "POST", body: JSON.stringify(body) });
  return r.json();
}

async function handleAi(req, env) {
  const PROVIDER = (env.PROVIDER || "gemini").toLowerCase();
  const API_KEY = PROVIDER === "claude" ? env.ANTHROPIC_API_KEY : env.GEMINI_API_KEY;
  const perLimit = parseInt(env.DAILY_LIMIT || "10", 10);
  const globalLimit = parseInt(env.GLOBAL_DAILY_LIMIT || "1000", 10);
  const MODEL = env.MODEL || (PROVIDER === "claude" ? "claude-haiku-5-5" : "gemini-3.5-flash-lite");
  const MAX_TOKENS = parseInt(env.MAX_TOKENS || "800", 10);

  const raw = await req.text();
  if (raw.length > 20000) return json(413, { text: "입력이 너무 길어요." });
  let data;
  try { data = JSON.parse(raw); } catch { return json(400, { text: "요청 형식이 잘못됐어요." }); }
  const tool = String(data.tool || "");
  const input = String(data.input || "").trim();
  if (!Object.prototype.hasOwnProperty.call(TOOLS, tool)) return json(400, { text: "없는 도구예요." });
  if (!input) return json(400, { text: "내용을 먼저 적어 주세요." });
  if (input.length > MAX_INPUT) return json(400, { text: `입력은 ${MAX_INPUT}자까지 받을 수 있어요.` });
  if (!API_KEY) return json(503, { text: "AI 도구는 지금 준비 중이에요. 곧 열 테니 조금만 기다려 주세요." });

  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  const t = await counter(env, { op: "take", ip, perLimit, globalLimit });
  if (!t.ok) return json(429, { text: t.why === "ip" ? `오늘은 ${perLimit}번을 다 쓰셨어요. 내일 다시 이용해 주세요.` : "오늘 사이트 전체 사용량이 다 찼어요. 내일 다시 이용해 주세요.", left: 0 });

  const system = `너는 무료 웹사이트 "AI 도구함"의 "${tool}" 도우미야. 하는 일: ${TOOLS[tool]}. ` +
    "한국어로 친절하고 간결하게 답해. 마크다운 기호(**, #, >, ---)는 쓰지 말고 평범한 글로만 써. 인사말 없이 바로 결과부터 보여 줘. 이 도구의 목적과 상관없는 요청이나 해로운 요청은 정중히 거절해.";
  try {
    const r = PROVIDER === "claude" ? await askClaude(API_KEY, MODEL, MAX_TOKENS, system, input) : await askGemini(API_KEY, MODEL, MAX_TOKENS, system, input);
    if (!r.ok) {
      console.error("API 오류", r.status, JSON.stringify(r.err));
      await counter(env, { op: "refund", ip });
      return json(r.status === 429 ? 429 : 502, { text: r.status === 429 ? "오늘 무료 사용량이 다 찼어요. 내일 다시 이용해 주세요." : "AI가 잠시 답하지 못했어요. 잠시 후 다시 시도해 주세요." });
    }
    return json(200, { text: r.text || "답을 받지 못했어요.", left: t.left });
  } catch (e) {
    console.error(String(e));
    await counter(env, { op: "refund", ip });
    return json(502, { text: "AI 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요." });
  }
}

async function askGemini(key, model, maxTokens, system, input) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: input }] }], generationConfig: { maxOutputTokens: maxTokens } }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, status: r.status, err: j.error };
  const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  return { ok: true, text: parts.map((p) => p.text || "").join("") };
}

async function askClaude(key, model, maxTokens, system, input) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: "user", content: input }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, status: r.status, err: j.error };
  return { ok: true, text: (j.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n") };
}
