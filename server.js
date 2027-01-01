// AI 도구함 서버
// 하는 일: 페이지(public/index.html)를 보여 주고, /api/ai 요청을 Claude API로 넘겨 답을 돌려줌
// 따로 설치할 것 없음 (Node 18 이상만 있으면 됨)
//
// 실행:  GEMINI_API_KEY=내키 node server.js   (구글 무료 키, 카드 필요 없음)
// 설정(환경 변수):
//   GEMINI_API_KEY     구글 AI Studio에서 받은 무료 키 (기본으로 이걸 씀)
//   ANTHROPIC_API_KEY  나중에 Claude(유료)로 바꾸고 싶을 때. PROVIDER=claude 와 함께 넣기
//   PROVIDER           gemini(기본) 또는 claude
//   API 키는 절대 페이지 코드에 넣지 말고 여기에만 둘 것
//   DAILY_LIMIT        한 사람(IP)당 하루 사용 횟수, 기본 10
//   GLOBAL_DAILY_LIMIT 사이트 전체 하루 사용 횟수 상한, 기본 1000 (무료 한도 안에서)
//   MODEL              gemini 기본 gemini-3.5-flash-lite, claude 기본 claude-haiku-5-5
//   MAX_TOKENS         답 길이 상한, 기본 800
//   PORT               기본 3000

const http = require("http");
const fs = require("fs");
const path = require("path");

const PROVIDER = (process.env.PROVIDER || "gemini").toLowerCase();
const API_KEY = PROVIDER === "claude" ? (process.env.ANTHROPIC_API_KEY || "") : (process.env.GEMINI_API_KEY || "");
const DAILY_LIMIT = parseInt(process.env.DAILY_LIMIT || "10", 10);
const GLOBAL_DAILY_LIMIT = parseInt(process.env.GLOBAL_DAILY_LIMIT || "1000", 10);
const MODEL = process.env.MODEL || (PROVIDER === "claude" ? "claude-haiku-5-5" : "gemini-3.5-flash-lite");
const MAX_TOKENS = parseInt(process.env.MAX_TOKENS || "800", 10);
const PORT = parseInt(process.env.PORT || "3000", 10);
const MAX_INPUT = 4000; // 입력 글자 수 상한

// AI 도구 목록은 site/data.js에서 가져옴. 목록에 없는 도구 이름은 거절 (계산 도구는 AI를 쓰지 않음)
const TOOLS = Object.fromEntries(require("./site/data").AI_TOOLS.map((t) => [t.name, t.desc]));

// 하루 사용 횟수 (서버 메모리에 저장, 날짜가 바뀌면 초기화)
let day = today();
let perIp = new Map();
let total = 0;
function today() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
}
function resetIfNewDay() {
  const d = today();
  if (d !== day) { day = d; perIp = new Map(); total = 0; }
}
function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  return (fwd ? String(fwd).split(",")[0] : req.socket.remoteAddress || "").trim();
}

function send(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

async function handleAi(req, res) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 20000) return send(res, 413, { text: "입력이 너무 길어요." });
  }
  let data;
  try { data = JSON.parse(body); } catch { return send(res, 400, { text: "요청 형식이 잘못됐어요." }); }

  const tool = String(data.tool || "");
  const input = String(data.input || "").trim();
  if (!TOOLS[tool]) return send(res, 400, { text: "없는 도구예요." });
  if (!input) return send(res, 400, { text: "내용을 먼저 적어 주세요." });
  if (input.length > MAX_INPUT) return send(res, 400, { text: `입력은 ${MAX_INPUT}자까지 받을 수 있어요.` });

  resetIfNewDay();
  const ip = clientIp(req);
  const used = perIp.get(ip) || 0;
  if (used >= DAILY_LIMIT) return send(res, 429, { text: `오늘은 ${DAILY_LIMIT}번을 다 쓰셨어요. 내일 다시 이용해 주세요.`, left: 0 });
  if (total >= GLOBAL_DAILY_LIMIT) return send(res, 429, { text: "오늘 사이트 전체 사용량이 다 찼어요. 내일 다시 이용해 주세요." });
  if (!API_KEY) return send(res, 503, { text: "AI 도구는 지금 준비 중이에요. 곧 열 테니 조금만 기다려 주세요." });

  perIp.set(ip, used + 1);
  total++;

  // 시스템 지시는 서버에서만 정함 (방문자가 바꿀 수 없음)
  const system = `너는 무료 웹사이트 "AI 도구함"의 "${tool}" 도우미야. 하는 일: ${TOOLS[tool]}. ` +
    "한국어로 친절하고 간결하게 답해. 마크다운 기호(**, #, >, ---)는 쓰지 말고 평범한 글로만 써. 인사말 없이 바로 결과부터 보여 줘. 이 도구의 목적과 상관없는 요청이나 해로운 요청은 정중히 거절해.";

  try {
    const { ok, status, text, err } = PROVIDER === "claude" ? await askClaude(system, input) : await askGemini(system, input);
    if (!ok) {
      console.error("API 오류", status, err);
      perIp.set(ip, used); total--; // 실패한 건 횟수에서 빼 줌
      const msg = status === 429 ? "오늘 무료 사용량이 다 찼어요. 내일 다시 이용해 주세요." : "AI가 잠시 답하지 못했어요. 잠시 후 다시 시도해 주세요.";
      return send(res, status === 429 ? 429 : 502, { text: msg });
    }
    return send(res, 200, { text: text || "답을 받지 못했어요.", left: DAILY_LIMIT - used - 1 });
  } catch (e) {
    console.error(e);
    perIp.set(ip, used); total--;
    return send(res, 502, { text: "AI 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요." });
  }
}

async function askGemini(system, input) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`;
  const r = await fetch(url, {
    method: "POST",
    headers: { "x-goog-api-key": API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: input }] }],
      generationConfig: { maxOutputTokens: MAX_TOKENS },
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, status: r.status, err: j.error };
  const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  return { ok: true, text: parts.map(p => p.text || "").join("") };
}

async function askClaude(system, input) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, system, messages: [{ role: "user", content: input }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, status: r.status, err: j.error };
  return { ok: true, text: (j.content || []).filter(c => c.type === "text").map(c => c.text).join("\n") };
}

const PUBLIC = path.join(__dirname, "public");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp" };

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/ai" && req.method === "POST") return handleAi(req, res);
  if (url.pathname === "/api/health") return send(res, 200, { ok: true, day, total });
  if (url.pathname === "/api/left") { resetIfNewDay(); return send(res, 200, { left: Math.max(0, DAILY_LIMIT - (perIp.get(clientIp(req)) || 0)) }); }
  let p = url.pathname === "/" ? "/index.html" : url.pathname;
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err && !path.extname(file)) return fs.readFile(file + ".html", (e2, b2) => { // /tools/age 처럼 .html 없이 와도 열기
      if (e2) { res.writeHead(404); return res.end("Not found"); }
      res.writeHead(200, { "Content-Type": TYPES[".html"] }); res.end(b2);
    });
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(buf);
  });
}).listen(PORT, () => console.log(`AI 도구함 서버: http://localhost:${PORT}  (${PROVIDER} · ${MODEL}, 1인 하루 ${DAILY_LIMIT}회, 전체 ${GLOBAL_DAILY_LIMIT}회${API_KEY ? "" : ", 키 없음: 준비 중 표시"})`));
