// 페이지 만들기: node build.js
// site/data.js(도구 내용)를 읽어 public/index.html, public/tools/*.html, sitemap.xml을 새로 만들어요.
const fs = require("fs");
const path = require("path");
const { CATS, TOOLS, AI_TOOLS } = require("./site/data");
const EX = require("./site/examples");
const SITE_URL = (process.env.SITE_URL || "https://tools.ai-dogu.kr").replace(/\/$/, "");
const NAME = "AI 도구함";
const OUT = path.join(__dirname, "public");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const catName = (id) => CATS.find((c) => c.id === id).name;
const ICON = {"pyeong": "🏠", "age": "🎂", "dday": "📅", "percent": "💯", "unit": "📐", "dutch": "🧾", "discount": "🏷️", "loan": "🏦", "saving": "🐷", "wage": "💵", "count": "🔢", "keyword": "🔑", "password": "🔐", "nickname": "✏️", "fortune": "🔮", "ladder": "🎲", "blog": "📝", "sns": "📱", "product": "🛍️", "youtube": "🎬", "spell": "✅", "poem": "🎵", "translate": "🌐", "foreign-mail": "✉️", "summary": "📄", "minutes": "🗒️", "email": "📧", "report": "📊", "excel": "📈", "cover-letter": "💼", "interview": "🎤", "idea": "💡", "explain": "🧠", "quiz": "❓", "english": "🗣️", "math": "➗", "code-explain": "💻", "code-make": "⌨️", "error": "🛠️", "recipe": "🍳", "travel": "✈️", "gift": "🎁", "workout": "💪"};
const POPULAR = ["loan", "pyeong", "age", "spell", "translate", "email"];
const SISTERS = [["🌸", "뽀송이 AI 생활도구", "운세, 꿈해몽, 이름 짓기", "https://ai-dogu.kr"], ["🎮", "잠깐플레이", "잠깐 쉬어 가는 미니게임", "https://play.ai-dogu.kr"], ["🌿", "M.H LIFE TOOLS", "생활 도구 모음", "https://life.ai-dogu.kr"]];
const NAV = CATS.map((c) => [c.id, c.name]); // 분류 9개 모두 메뉴에

const head = (title, desc, depth, url) => `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE_URL}${url}">
<meta name="naver-site-verification" content="f628ec8afc8aa3f59c0128ed0104b28ec6d48fa3" />
<link rel="stylesheet" href="${depth}style.css">
${adHead}</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="${depth}"><b>AI</b>${NAME}</a><nav class="nav">${NAV.map(([id, n]) => `<a href="${depth}#${id}">${n}</a>`).join("")}</nav></div></header>
`;
const sideSis = () => `<aside class="side-sis" aria-label="함께 보면 좋은 사이트"><h3>함께 보면 좋은 사이트</h3>${SISTERS.map(([i, n, d, u]) => `<a href="${u}"><b>${i} ${n}</b><span>${d}</span></a>`).join("")}</aside>`;
const foot = (depth) => sideSis() + `<footer><div class="wrap"><a href="${depth}">${NAME} 홈</a><a href="${depth}privacy">개인정보처리방침</a><a href="${depth}terms">이용약관</a><a href="${depth}contact">문의하기</a><a href="${depth}sitemap.xml">사이트맵</a><br><span class="sis">함께 보면 좋은 사이트: ${SISTERS.map(([i, n, , u]) => `<a href="${u}">${i} ${n}</a>`).join("")}</span><br>© ${NAME} · 계산 도구는 브라우저에서만 계산하고 입력값을 저장하지 않아요.</div></footer>
<script src="${depth}app.js"></script>
</body>
</html>
`;
// 광고 켜기: 애드센스 승인 후 SHOW_ADS=true, ADSENSE_CLIENT=ca-pub-... 로 다시 빌드하세요.
// 끈 상태(기본)에서는 광고 코드가 HTML에 한 글자도 들어가지 않아요.
const SHOW_ADS = process.env.SHOW_ADS === "true";
const ADSENSE_CLIENT = process.env.ADSENSE_CLIENT || "";
const ADS_ON = SHOW_ADS && /^ca-pub-\d+$/.test(ADSENSE_CLIENT);
const adHead = ADS_ON ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}" crossorigin="anonymous"></script>\n` : "";
const ad = () => ADS_ON ? `<div class="adslot"><ins class="adsbygoogle" style="display:block" data-ad-client="${ADSENSE_CLIENT}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>` : "";

function toolPage(t) {
  const isAi = t.kind === "ai";
  const related = TOOLS.filter((x) => x.cat === t.cat && x.slug !== t.slug).slice(0, 4);
  let body = head(`${t.name} | ${NAME}`, `${t.desc} ${isAi ? "AI가 바로 답해 줘요." : "회원가입 없이 무료로 바로 계산돼요."}`, "../", `/tools/${t.slug}`);
  body += `<main class="wrap">
<div class="crumb"><a href="../">홈</a> / <a href="../#${t.cat}">${catName(t.cat)}</a> / ${esc(t.name)}</div>
<span class="badge">${isAi ? "AI 도구 · 하루 사용 횟수 제한" : "AI 없이 바로 계산 · 무제한"}</span>
<h1>${esc(t.name)}</h1>
<p class="lead">${esc(t.desc)}</p>
<div class="card" id="tool" data-slug="${t.slug}" data-kind="${t.kind}" data-name="${esc(t.name)}"${t.ph ? ` data-ph="${esc(t.ph)}"` : ""}><noscript>이 도구를 쓰려면 브라우저에서 자바스크립트를 켜 주세요.</noscript></div>
<section class="sec"><h2>어떤 상황에서 쓰나요?</h2><p>${esc(t.when)}</p></section>
${ad()}
`;
  if (isAi) {
    body += `<section class="sec"><h2>한눈에 보는 활용표</h2><div class="card" style="padding:0;overflow:auto"><table>
<tr><th>요청 방식</th><th>예시</th><th>기대되는 차이</th></tr>
<tr><td><b>막연한 요청</b></td><td>${esc(t.name)} 부탁해</td><td>누구에게나 맞는 평범한 답이 나와요</td></tr>
<tr><td><b>목적 적기</b></td><td>${esc((t.ph || "").replace(/^예\)\s*/, ""))}</td><td>목적에 맞는 내용으로 좁혀져요</td></tr>
<tr><td><b>조건까지 적기</b></td><td>${esc(t.example)}</td><td>형식과 길이가 맞아 바로 쓰기 좋아요</td></tr>
</table></div></section>
<section class="sec"><h2>따라 하기: 이렇게 요청해 보세요</h2><div class="prompt">${esc(t.example)}</div><div class="btns"><button class="btn" id="use-example" data-text="${esc(t.example)}">이 예시로 해 보기</button></div></section>
<section class="sec"><h2>어떤 결과가 나올까요?</h2><p class="small">설명을 위한 예시예요. 실제 AI 답은 매번 조금씩 달라요.</p><div class="sample">${esc(t.result)}</div></section>
`;
  } else {
    const ex = EX[t.slug] || [];
    body += `<section class="sec"><h2>계산 공식</h2><div class="formula">${esc(t.formula)}</div></section>
${ex.length ? `<section class="sec"><h2>예시로 보기</h2><div class="card" style="padding:0;overflow:auto"><table><tr><th>이럴 때</th><th>결과</th></tr>${ex.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join("")}</table></div></section>` : ""}
`;
  }
  body += `<section class="sec"><h2>사용 순서</h2><ol>${t.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></section>
${t.tips && t.tips.length ? `<section class="sec"><h2>사용 전 알아 두세요</h2><ul>${t.tips.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></section>` : ""}
${ad()}
${related.length ? `<section class="sec"><h2>함께 쓰기 좋은 도구</h2><div class="grid">${related.map(card("../")).join("")}</div></section>` : ""}
</main>
` + foot("../");
  return body;
}

const card = (depth) => (t) => `<a class="tool" data-k="${esc(catName(t.cat))}" href="${depth}tools/${t.slug}" style="--c:${(CAT_INFO[t.cat] || [])[0] || "var(--accent)"}"><span class="ico" aria-hidden="true">${ICON[t.slug] || "🧰"}</span><span class="tag${t.kind === "ai" ? " ai" : ""}">${t.kind === "ai" ? "AI" : "바로 계산"}</span><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p><span class="go" aria-hidden="true">→</span></a>`;

const CAT_INFO = {
  calc: ["#0ea5e9", "평수, 나이, 날짜처럼 자주 찾는 계산"],
  money: ["#10b981", "대출 이자, 월급, 할인처럼 돈이 걸린 계산"],
  text: ["#8b5cf6", "글자 수 세기와 텍스트 정리"],
  fun: ["#f59e0b", "가볍게 해 보는 재미 도구"],
  write: ["#6366f1", "블로그, SNS, 상품 설명 초안을 AI가 써 줘요"],
  lang: ["#06b6d4", "번역하고 긴 글을 짧게 줄여요"],
  work: ["#3b82f6", "메일, 보고서, 회의록 같은 업무 글"],
  study: ["#ec4899", "공부 정리와 코드 도움"],
  life: ["#f97316", "메뉴, 선물, 여행처럼 생활 속 고민"],
};
function indexPage() {
  const calcN = TOOLS.filter((t) => t.kind === "calc").length, aiN = TOOLS.length - calcN;
  let h = head(`${NAME} | 무료 생활 계산기와 AI 도구 ${TOOLS.length}가지`, `평수 변환, 만 나이, 대출 이자, 글자 수 세기 같은 생활 계산기 ${calcN}가지와 글쓰기·번역·요약 AI 도구 ${aiN}가지를 회원가입 없이 무료로 써 보세요.`, "", "/");
  h += `<main>
<section class="hero"><div class="wrap">
<div class="eyebrow">무료 · 회원가입 없음</div>
<h1>필요한 계산과 글쓰기,<br><span>한곳에서 바로</span></h1>
<p class="lead">생활 계산기 ${calcN}가지는 AI 없이 바로 계산되고, AI 도구 ${aiN}가지는 글쓰기·번역·요약을 도와줘요. 도구마다 쓰는 방법과 예시가 함께 있어요.</p>
<div class="find"><input id="find" type="search" placeholder="어떤 도구를 찾으세요? 예) 이자, 맞춤법, 번역" aria-label="도구 검색" autocomplete="off"></div>
<p class="small find-none" id="find-none" hidden>찾는 도구가 없어요. 다른 낱말로 찾아 보세요.</p>
<div class="stats"><div><b>${calcN}</b><span>생활 계산기</span></div><div><b>${aiN}</b><span>AI 도구</span></div><div><b>0원</b><span>이용 요금</span></div></div>
</div></section>
<div class="wrap">
<nav class="catnav" aria-label="분류">${CATS.map((c) => `<a href="#${c.id}" style="--c:${(CAT_INFO[c.id] || [])[0] || "var(--accent)"}"><i></i>${c.name}<em>${TOOLS.filter((t) => t.cat === c.id).length}</em></a>`).join("")}</nav>
<section class="sec pop" id="pop"><div class="cathead"><h2>바로 써 보기 좋은 도구</h2><p>처음 오셨다면 이것부터 눌러 보세요</p></div><div class="grid">${POPULAR.map((sl) => TOOLS.find((t) => t.slug === sl)).filter(Boolean).map(card("")).join("")}</div></section>
`;
  CATS.forEach((c, i) => {
    const list = TOOLS.filter((t) => t.cat === c.id);
    const [color, note] = CAT_INFO[c.id] || ["var(--accent)", ""];
    h += `<section class="sec cat" id="${c.id}" style="--c:${color}"><div class="cathead"><h2>${c.name}</h2><span>${list.length}개</span>${note ? `<p>${note}</p>` : ""}</div><div class="grid">${list.map(card("")).join("")}</div></section>\n`;
    if (i === 0 || i === 4) h += ad();
  });
  h += `<section class="sec sisters"><div class="cathead"><h2>함께 보면 좋은 사이트</h2><p>같은 곳에서 만든 무료 사이트예요</p></div><div class="grid">${SISTERS.map(([i, n, d, u]) => `<a class="tool sis-card" href="${u}"><span class="ico" aria-hidden="true">${i}</span><h3>${n}</h3><p>${d}</p><span class="go" aria-hidden="true">↗</span></a>`).join("")}</div></section>\n`;
  h += `</div></main>\n` + foot("");
  return h;
}

fs.mkdirSync(path.join(OUT, "tools"), { recursive: true });
for (const f of fs.readdirSync(path.join(OUT, "tools"))) if (f.endsWith(".html")) fs.unlinkSync(path.join(OUT, "tools", f));
fs.writeFileSync(path.join(OUT, "index.html"), indexPage());
TOOLS.forEach((t) => fs.writeFileSync(path.join(OUT, "tools", t.slug + ".html"), toolPage(t)));
// 안내 페이지 (개인정보처리방침, 이용약관, 문의)
// 문의 메일은 봇이 바로 긁어 가지 않게 두 조각으로 나눠 두고, 화면에서 자바스크립트로 합쳐 보여 줌
const MAIL_USER = "ymh123547", MAIL_HOST = "gmail.com";
const mailTag = `<span class="mail" data-u="${MAIL_USER}" data-h="${MAIL_HOST}">${MAIL_USER} [at] ${MAIL_HOST.replace(".", " [dot] ")}</span>`;
const UPDATED = "2027년 1월 1일";
const infoPage = (slug, title, desc, html) => {
  fs.writeFileSync(path.join(OUT, slug + ".html"), head(`${title} | ${NAME}`, desc, "./", "/" + slug) +
    `<main class="wrap doc"><div class="crumb"><a href="./">홈</a> / ${title}</div><h1>${title}</h1>\n${html}\n</main>\n` + foot("./"));
};
infoPage("privacy", "개인정보처리방침", `${NAME}가 어떤 정보를 어떻게 다루는지 안내해요.`, `
<p class="small">시행일: ${UPDATED}</p>
<p>${NAME}(이하 "사이트")는 회원가입 없이 쓰는 무료 도구 모음이에요. 이름, 전화번호 같은 개인정보를 따로 받지 않아요. 이 방침은 사이트를 쓰는 동안 어떤 정보가 오가는지 알려 드려요.</p>
<h2>1. 계산 도구</h2>
<p>평수 변환, 나이 계산, 대출 이자 같은 계산 도구는 여러분의 브라우저 안에서만 계산해요. 입력한 값은 사이트 서버로 보내지 않고 저장하지도 않아요.</p>
<h2>2. AI 도구</h2>
<ul>
<li>AI 도구에 적은 글은 답을 만들기 위해 사이트 서버를 거쳐 Google의 Gemini API로 보내져요. 사이트는 이 글을 따로 저장하지 않아요.</li>
<li>Google의 무료 API 약관에 따라 Google이 입력된 내용을 서비스 개선에 쓸 수 있어요. 그러니 이름, 주민등록번호, 연락처, 계좌번호 같은 개인정보나 회사 기밀은 적지 마세요.</li>
<li>하루 사용 횟수를 세기 위해 접속한 IP 주소를 그날 하루 동안만 보관하고, 날짜가 바뀌면 지워요.</li>
</ul>
<h2>3. 접속 기록</h2>
<p>사이트를 운영하는 서버 회사(Cloudflare, Render)는 보안과 오류 확인을 위해 접속 시간, IP 주소, 브라우저 종류 같은 기록을 일정 기간 남길 수 있어요.</p>
<h2>4. 쿠키와 광고</h2>
<ul>
<li>사이트는 지금 자체 쿠키를 쓰지 않아요.</li>
<li>사이트에 Google 애드센스 광고가 붙으면, Google을 비롯한 제3자 광고 회사가 쿠키를 써서 여러분이 이 사이트나 다른 사이트를 방문한 기록을 바탕으로 광고를 보여 줄 수 있어요.</li>
<li>맞춤 광고를 원하지 않으면 <a href="https://adssettings.google.com" rel="noopener">Google 광고 설정</a>에서 끌 수 있어요. Google이 광고에 정보를 쓰는 방식은 <a href="https://policies.google.com/technologies/ads" rel="noopener">Google 광고 정책 안내</a>에서 볼 수 있어요.</li>
</ul>
<h2>5. 어린이</h2>
<p>사이트는 만 14세 미만 어린이의 개인정보를 일부러 모으지 않아요.</p>
<h2>6. 문의</h2>
<p>개인정보와 관련해 궁금한 점은 ${mailTag} 로 메일 보내 주세요.</p>
<h2>7. 방침이 바뀔 때</h2>
<p>이 방침이 바뀌면 이 페이지에 시행일과 함께 알려 드려요.</p>`);
infoPage("terms", "이용약관", `${NAME} 이용약관이에요.`, `
<p class="small">시행일: ${UPDATED}</p>
<h2>1. 서비스</h2>
<p>${NAME}(이하 "사이트")는 생활 계산기와 AI 도구를 회원가입 없이 무료로 제공해요. 사이트는 광고로 운영될 수 있어요.</p>
<h2>2. 결과의 정확성</h2>
<ul>
<li>계산 도구의 결과는 일반적인 공식으로 어림한 값이에요. 대출, 세금, 급여처럼 돈이 걸린 일은 금융기관이나 전문가에게 꼭 다시 확인해 주세요.</li>
<li>AI 도구의 답은 틀리거나 오래된 내용이 섞일 수 있어요. 중요한 결정에는 그대로 쓰지 말고 직접 확인해 주세요.</li>
<li>사이트는 결과를 써서 생긴 손해에 대해 책임지지 않아요.</li>
</ul>
<h2>3. 이용 제한</h2>
<ul>
<li>AI 도구는 한 사람이 하루에 쓸 수 있는 횟수와 사이트 전체의 하루 사용량이 정해져 있어요.</li>
<li>다른 사람을 해치거나 속이는 글, 불법적인 내용, 다른 사람의 개인정보를 만들거나 넣는 데 쓰면 안 돼요.</li>
<li>자동 프로그램으로 한꺼번에 많이 요청하는 것도 막을 수 있어요.</li>
</ul>
<h2>4. 저작권</h2>
<p>사이트의 디자인과 설명 글은 사이트에 권리가 있어요. 도구로 만든 결과물은 여러분이 자유롭게 쓸 수 있지만, 그 내용에 대한 책임은 쓰는 사람에게 있어요.</p>
<h2>5. 서비스 변경</h2>
<p>사이트는 도구를 바꾸거나 없애거나, 운영을 멈출 수 있어요. 약관이 바뀌면 이 페이지에 알려 드려요.</p>
<h2>6. 문의</h2>
<p>궁금한 점은 ${mailTag} 로 보내 주세요.</p>`);
infoPage("contact", "문의하기", `${NAME}에 의견이나 오류를 알려 주세요.`, `
<p class="lead">도구가 이상하게 계산되거나, 새로 있었으면 하는 도구가 있으면 편하게 메일 주세요.</p>
<div class="card"><b>메일 주소</b><p style="font-size:18px;margin:6px 0 0">${mailTag}</p></div>
<h2>이렇게 적어 주시면 빨리 확인할 수 있어요</h2>
<ul><li>어떤 도구였는지 (예: 대출 이자 계산기)</li><li>무엇을 넣었고 어떤 결과가 나왔는지</li><li>휴대폰인지 컴퓨터인지</li></ul>
<p class="small">메일로 받은 주소와 내용은 답장과 사이트 개선에만 쓰고, 다른 곳에 넘기지 않아요.</p>`);

const urls = ["/", ...TOOLS.map((t) => `/tools/${t.slug}`), "/privacy", "/terms", "/contact"];
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
fs.writeFileSync(path.join(__dirname, "worker", "tools.json"), JSON.stringify(Object.fromEntries(AI_TOOLS.map((t) => [t.name, t.desc])), null, 1) + "\n");
fs.writeFileSync(path.join(OUT, "404.html"), head(`페이지를 찾을 수 없어요 | ${NAME}`, "찾는 페이지가 없어요.", "/", "/") + `<main class="wrap"><section class="sec"><h1>페이지를 찾을 수 없어요</h1><p class="lead">주소가 바뀌었거나 없는 페이지예요.</p><p><a class="btn" href="/">홈으로 가기</a></p></section></main>\n` + foot("/"));
// ads.txt: 광고를 켤 때만 만들고, 끈 상태에서는 지움
const adsTxt = path.join(OUT, "ads.txt");
if (ADS_ON) fs.writeFileSync(adsTxt, `google.com, ${ADSENSE_CLIENT.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`);
else if (fs.existsSync(adsTxt)) fs.unlinkSync(adsTxt);
console.log(`만든 페이지: ${urls.length}개 (주소 기준: ${SITE_URL})`);
