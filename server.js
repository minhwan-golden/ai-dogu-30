// AI 도구함 30 서버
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

// 도구 이름 목록 (페이지와 같아야 함). 목록에 없는 도구 이름은 거절
const TOOLS = {
  "블로그 글 쓰기": "주제만 넣으면 블로그 글 한 편",
  "SNS 문구": "인스타·스레드용 짧은 글과 해시태그",
  "상품 설명": "쇼핑몰 상세페이지 문구",
  "유튜브 대본": "영상 대본과 제목 아이디어",
  "맞춤법·문장 다듬기": "어색한 문장을 자연스럽게",
  "시·노랫말 짓기": "원하는 느낌의 짧은 창작",
  "번역기": "자연스러운 한국어↔외국어 번역",
  "외국어 메일": "해외 거래처용 메일",
  "긴 글 요약": "기사·보고서를 세 줄로",
  "회의록 정리": "결정 사항과 할 일 뽑기",
  "핵심 키워드": "글에서 중요한 단어 뽑기",
  "이메일 작성": "상황만 말하면 정중한 메일",
  "보고서 뼈대": "목차와 항목 잡기",
  "엑셀 수식 도우미": "하고 싶은 계산을 수식으로",
  "자기소개서": "지원 회사에 맞춘 자소서",
  "면접 질문 연습": "예상 질문과 답변 예시",
  "사업 아이디어": "주제별 사업 아이디어",
  "개념 쉽게 설명": "어려운 내용을 초등학생 눈높이로",
  "퀴즈 만들기": "공부한 내용으로 문제 출제",
  "영어 회화 연습": "상황별 영어 대화",
  "수학 풀이": "풀이 과정을 단계별로",
  "코드 설명": "코드가 하는 일을 한국어로",
  "코드 만들기": "원하는 기능의 코드",
  "오류 해결": "에러 메시지 원인과 해결법",
  "오늘 뭐 먹지": "냉장고 재료로 요리 추천",
  "여행 일정": "도시별 하루 일정 짜기",
  "선물 추천": "받을 사람에 맞는 선물",
  "운동 루틴": "내 수준에 맞는 운동 계획",
  "이름·닉네임 짓기": "가게·게임·반려동물 이름",
  "오늘의 운세 이야기": "재미로 보는 하루 이야기",
};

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
  const system = `너는 무료 웹사이트 "AI 도구함 30"의 "${tool}" 도우미야. 하는 일: ${TOOLS[tool]}. ` +
    "한국어로 친절하고 간결하게 답해. 이 도구의 목적과 상관없는 요청이나 해로운 요청은 정중히 거절해.";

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
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8" };

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/ai" && req.method === "POST") return handleAi(req, res);
  if (url.pathname === "/api/health") return send(res, 200, { ok: true, day, total });
  let p = url.pathname === "/" ? "/index.html" : url.pathname;
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(buf);
  });
}).listen(PORT, () => console.log(`AI 도구함 30 서버: http://localhost:${PORT}  (${PROVIDER} · ${MODEL}, 1인 하루 ${DAILY_LIMIT}회, 전체 ${GLOBAL_DAILY_LIMIT}회${API_KEY ? "" : ", 키 없음: 준비 중 표시"})`));
