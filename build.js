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
const NAV = [["calc", "생활 계산기"], ["money", "돈 계산"], ["text", "글자·텍스트"], ["write", "AI 글쓰기"], ["work", "AI 업무"]];

const head = (title, desc, depth, url) => `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE_URL}${url}">
<link rel="stylesheet" href="${depth}style.css">
${adHead}</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="${depth}"><b>AI</b>${NAME}</a><nav class="nav">${NAV.map(([id, n]) => `<a href="${depth}#${id}">${n}</a>`).join("")}</nav></div></header>
`;
const foot = (depth) => `<footer><div class="wrap"><a href="${depth}">${NAME} 홈</a><a href="${depth}sitemap.xml">사이트맵</a><br>© ${NAME} · 계산 도구는 브라우저에서만 계산하고 입력값을 저장하지 않아요.</div></footer>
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

const card = (depth) => (t) => `<a class="tool" href="${depth}tools/${t.slug}"><span class="badge">${t.kind === "ai" ? "AI" : "바로 계산"}</span><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p></a>`;

function indexPage() {
  const calcN = TOOLS.filter((t) => t.kind === "calc").length, aiN = TOOLS.length - calcN;
  let h = head(`${NAME} | 무료 생활 계산기와 AI 도구 ${TOOLS.length}가지`, `평수 변환, 만 나이, 대출 이자, 글자 수 세기 같은 생활 계산기 ${calcN}가지와 글쓰기·번역·요약 AI 도구 ${aiN}가지를 회원가입 없이 무료로 써 보세요.`, "", "/");
  h += `<main class="wrap">
<section style="padding:26px 0 6px"><div class="small" style="font-weight:700;color:var(--accent)">무료 · 회원가입 없음</div>
<h1 style="font-size:30px">생활 계산기와 AI 도구 ${TOOLS.length}가지</h1>
<p class="lead">계산기 ${calcN}가지는 AI 없이 브라우저에서 바로 계산되고, 글쓰기·번역·요약 같은 AI 도구 ${aiN}가지는 하루 정해진 횟수만큼 무료로 쓸 수 있어요. 도구마다 쓰는 방법과 예시가 함께 있어요.</p></section>
<div class="chips">${CATS.map((c) => `<a href="#${c.id}">${c.name}</a>`).join("")}</div>
`;
  CATS.forEach((c, i) => {
    const list = TOOLS.filter((t) => t.cat === c.id);
    h += `<section class="sec" id="${c.id}"><h2>${c.name}</h2><div class="grid">${list.map(card("")).join("")}</div></section>\n`;
    if (i === 0 || i === 4) h += ad();
  });
  h += ad() + `</main>\n` + foot("");
  return h;
}

fs.mkdirSync(path.join(OUT, "tools"), { recursive: true });
for (const f of fs.readdirSync(path.join(OUT, "tools"))) if (f.endsWith(".html")) fs.unlinkSync(path.join(OUT, "tools", f));
fs.writeFileSync(path.join(OUT, "index.html"), indexPage());
TOOLS.forEach((t) => fs.writeFileSync(path.join(OUT, "tools", t.slug + ".html"), toolPage(t)));
const urls = ["/", ...TOOLS.map((t) => `/tools/${t.slug}`)];
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
fs.writeFileSync(path.join(__dirname, "worker", "tools.json"), JSON.stringify(Object.fromEntries(AI_TOOLS.map((t) => [t.name, t.desc])), null, 1) + "\n");
fs.writeFileSync(path.join(OUT, "404.html"), head(`페이지를 찾을 수 없어요 | ${NAME}`, "찾는 페이지가 없어요.", "/", "/") + `<main class="wrap"><section class="sec"><h1>페이지를 찾을 수 없어요</h1><p class="lead">주소가 바뀌었거나 없는 페이지예요.</p><p><a class="btn" href="/">홈으로 가기</a></p></section></main>\n` + foot("/"));
// ads.txt: 광고를 켤 때만 만들고, 끈 상태에서는 지움
const adsTxt = path.join(OUT, "ads.txt");
if (ADS_ON) fs.writeFileSync(adsTxt, `google.com, ${ADSENSE_CLIENT.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`);
else if (fs.existsSync(adsTxt)) fs.unlinkSync(adsTxt);
console.log(`만든 페이지: ${urls.length}개 (주소 기준: ${SITE_URL})`);
