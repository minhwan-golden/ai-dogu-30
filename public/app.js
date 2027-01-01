// AI 도구함: 도구 화면을 그리고 계산하는 스크립트 (AI가 필요 없는 도구는 모두 여기서 계산해요)
(function () {
  const box = document.getElementById("tool");
  if (!box) return;
  const slug = box.dataset.slug, kind = box.dataset.kind, name = box.dataset.name;
  const $ = (id) => document.getElementById(id);
  const won = (n) => Math.round(n).toLocaleString("ko-KR");
  const num = (id) => { const v = parseFloat(String($(id).value).replace(/,/g, "")); return isNaN(v) ? null : v; };
  const show = (html) => { $("out").innerHTML = html; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const rnd = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const ymd = (d) => `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const parseDate = (v) => { if (!v) return null; const [y, m, d] = v.split("-").map(Number); return new Date(y, m - 1, d); };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const DAY = 86400000;
  const btns = (run, label = "계산하기") => `<div class="btns"><button class="btn" id="go">${label}</button><button class="btn ghost" id="reset">초기화</button></div><div class="out" id="out">값을 넣고 ${label}를 눌러 주세요.</div>`;

  const UI = {
    pyeong: { html: `<div class="row"><div><label for="a">면적</label><input id="a" inputmode="decimal" value="84"></div><div><label for="u">입력 단위</label><select id="u"><option value="m">㎡ (제곱미터)</option><option value="p">평</option></select></div></div>` + btns(),
      run() { const a = num("a"); if (a === null) return show("숫자를 넣어 주세요."); const k = 400 / 121;
        if ($("u").value === "m") show(`${a.toLocaleString()} ㎡는<span class="big">${(a / k).toFixed(2)} 평</span>`);
        else show(`${a.toLocaleString()} 평은<span class="big">${(a * k).toFixed(2)} ㎡</span>`); } },
    age: { html: `<div class="row"><div><label for="b">생년월일</label><input id="b" type="date" value="2000-05-10"></div><div><label for="t">기준 날짜</label><input id="t" type="date"></div></div>` + btns(),
      init() { $("t").value = iso(today()); },
      run() { const b = parseDate($("b").value), t = parseDate($("t").value) || today(); if (!b) return show("생년월일을 골라 주세요."); if (b > t) return show("생년월일이 기준 날짜보다 늦어요.");
        let age = t.getFullYear() - b.getFullYear(); const had = t.getMonth() > b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() >= b.getDate()); if (!had) age--;
        let next = new Date(t.getFullYear(), b.getMonth(), b.getDate()); if (next < t) next = new Date(t.getFullYear() + 1, b.getMonth(), b.getDate());
        const left = Math.round((next - t) / DAY);
        show(`${ymd(t)} 기준 만 나이<span class="big">만 ${age}세</span>연 나이 ${t.getFullYear() - b.getFullYear()}세 · ${left === 0 ? "오늘이 생일이에요!" : `다음 생일까지 ${left}일`}`); } },
    dday: { html: `<div class="row"><div><label for="s">시작 날짜</label><input id="s" type="date"></div><div><label for="e">끝 날짜</label><input id="e" type="date"></div></div><label style="font-weight:400"><input type="checkbox" id="inc" style="width:auto"> 시작일 포함 (기념일 세는 방식)</label><label for="n">시작 날짜부터 며칠 뒤? (선택)</label><input id="n" inputmode="numeric" placeholder="예) 100">` + btns(),
      init() { $("s").value = iso(today()); const e = today(); e.setDate(e.getDate() + 100); $("e").value = iso(e); },
      run() { const s = parseDate($("s").value), e = parseDate($("e").value); if (!s) return show("시작 날짜를 골라 주세요."); let h = "";
        if (e) { let d = Math.round((e - s) / DAY); if ($("inc").checked) d += d >= 0 ? 1 : -1; h += `${ymd(s)} → ${ymd(e)}<span class="big">${d >= 0 ? d + "일" : "이미 " + -d + "일 지남"}</span>`; }
        const n = num("n"); if (n !== null) { const x = new Date(s.getTime()); x.setDate(x.getDate() + Math.round(n) - ($("inc").checked ? 1 : 0)); h += `${h ? "<br>" : ""}${Math.round(n)}일 뒤: <b>${ymd(x)}</b>`; }
        show(h || "끝 날짜나 며칠 뒤를 넣어 주세요."); } },
    percent: { html: `<label for="m">계산 종류</label><select id="m"><option value="of">A의 B%는 얼마?</option><option value="ratio">A는 B의 몇 %?</option><option value="chg">A에서 B로 바뀌면 몇 % 변화?</option></select><div class="row"><div><label for="a">A</label><input id="a" inputmode="decimal" value="50000"></div><div><label for="b">B</label><input id="b" inputmode="decimal" value="15"></div></div>` + btns(),
      run() { const a = num("a"), b = num("b"); if (a === null || b === null) return show("숫자 두 개를 넣어 주세요."); const m = $("m").value; const f = (x) => (+x.toFixed(4)).toLocaleString();
        if (m === "of") show(`${f(a)}의 ${f(b)}%는<span class="big">${f(a * b / 100)}</span>`);
        else if (m === "ratio") { if (b === 0) return show("B가 0이면 계산할 수 없어요."); show(`${f(a)}는 ${f(b)}의<span class="big">${f(a / b * 100)}%</span>`); }
        else { if (a === 0) return show("처음 값(A)이 0이면 변화율을 계산할 수 없어요."); const c = (b - a) / a * 100; show(`${f(a)} → ${f(b)}<span class="big">${f(Math.abs(c))}% ${c >= 0 ? "증가" : "감소"}</span>`); } } },
    unit: { html: `<label for="k">종류</label><select id="k"><option value="len">길이</option><option value="wt">무게</option><option value="tmp">온도</option></select><div class="row"><div><label for="a">값</label><input id="a" inputmode="decimal" value="27"></div><div><label for="f">이 단위에서</label><select id="f"></select></div></div><label for="to">이 단위로</label><select id="to"></select>` + btns(),
      U: { len: { mm: 0.001, cm: 0.01, m: 1, km: 1000, "인치": 0.0254, "피트": 0.3048, "야드": 0.9144, "마일": 1609.344 }, wt: { g: 0.001, kg: 1, t: 1000, "온스": 0.028349523125, "파운드": 0.45359237, "근(600g)": 0.6 }, tmp: { "섭씨(℃)": 0, "화씨(℉)": 0, "켈빈(K)": 0 } },
      fill() { const u = Object.keys(this.U[$("k").value]); const o = u.map((x) => `<option>${x}</option>`).join(""); $("f").innerHTML = o; $("to").innerHTML = o; if ($("k").value === "len") { $("f").value = "인치"; $("to").value = "cm"; } else if ($("k").value === "wt") { $("f").value = "파운드"; $("to").value = "kg"; } else { $("f").value = "화씨(℉)"; $("to").value = "섭씨(℃)"; } },
      init() { this.fill(); $("k").onchange = () => this.fill(); },
      run() { const a = num("a"); if (a === null) return show("숫자를 넣어 주세요."); const k = $("k").value, f = $("f").value, t = $("to").value; let r;
        if (k === "tmp") { const c = f.startsWith("섭") ? a : f.startsWith("화") ? (a - 32) * 5 / 9 : a - 273.15; r = t.startsWith("섭") ? c : t.startsWith("화") ? c * 9 / 5 + 32 : c + 273.15; }
        else r = a * this.U[k][f] / this.U[k][t];
        show(`${a.toLocaleString()} ${f} =<span class="big">${(+r.toPrecision(8)).toLocaleString(undefined, { maximumFractionDigits: 4 })} ${t}</span>`); } },
    dutch: { html: `<div class="row"><div><label for="a">총액 (원)</label><input id="a" inputmode="numeric" value="87000"></div><div><label for="n">인원</label><input id="n" inputmode="numeric" value="4"></div></div><label for="r">올림 단위</label><select id="r"><option value="1">올림 안 함</option><option value="10">10원</option><option value="100">100원</option><option value="1000" selected>1,000원</option></select>` + btns(),
      run() { const a = num("a"), n = Math.round(num("n") || 0), r = +$("r").value; if (a === null || n < 1) return show("총액과 인원을 넣어 주세요."); const each = Math.ceil(a / n / r) * r;
        show(`${won(a)}원 ÷ ${n}명<span class="big">1인당 ${won(each)}원</span>${each * n - a > 0 ? `모두 내면 ${won(each * n - a)}원이 남아요.` : "남는 돈 없이 딱 맞아요."}`); } },
    discount: { html: `<label for="a">정가 (원)</label><input id="a" inputmode="numeric" value="100000"><div class="row"><div><label for="d1">할인율 (%)</label><input id="d1" inputmode="decimal" value="30"></div><div><label for="d2">추가 할인율 (%) · 없으면 비워 두기</label><input id="d2" inputmode="decimal" value="20"></div></div>` + btns(),
      run() { const a = num("a"), d1 = num("d1") || 0, d2 = num("d2") || 0; if (a === null) return show("정가를 넣어 주세요."); const p = a * (1 - d1 / 100) * (1 - d2 / 100);
        show(`최종 가격<span class="big">${won(p)}원</span>아낀 돈 ${won(a - p)}원 · 총 할인율 ${(+((1 - p / a) * 100).toFixed(2))}%`); } },
    loan: { html: `<label for="a">대출 금액 (원)</label><input id="a" inputmode="numeric" value="10000000"><div class="row"><div><label for="r">연이율 (%)</label><input id="r" inputmode="decimal" value="5"></div><div><label for="n">기간 (개월)</label><input id="n" inputmode="numeric" value="36"></div></div>` + btns(),
      run() { const P = num("a"), y = num("r"), n = Math.round(num("n") || 0); if (P === null || y === null || n < 1) return show("세 칸을 모두 넣어 주세요."); const r = y / 100 / 12; const m = r === 0 ? P / n : P * r * (1 + r) ** n / ((1 + r) ** n - 1);
        show(`매달 갚을 돈 (원리금균등)<span class="big">${won(m)}원</span>총 이자 ${won(m * n - P)}원 · 총 상환액 ${won(m * n)}원`); } },
    saving: { html: `<label for="a">매달 넣을 돈 (원)</label><input id="a" inputmode="numeric" value="300000"><div class="row"><div><label for="r">연이율 (%)</label><input id="r" inputmode="decimal" value="4"></div><div><label for="n">기간 (개월)</label><input id="n" inputmode="numeric" value="12"></div></div><label for="tx">과세</label><select id="tx"><option value="0.154">일반 과세 (15.4%)</option><option value="0.095">세금우대 (9.5%)</option><option value="0">비과세</option></select>` + btns(),
      run() { const a = num("a"), y = num("r"), n = Math.round(num("n") || 0), tx = +$("tx").value; if (a === null || y === null || n < 1) return show("세 칸을 모두 넣어 주세요."); const i = a * (y / 100 / 12) * n * (n + 1) / 2, tax = Math.floor(i * tx);
        show(`만기에 받는 돈 (세후)<span class="big">${won(a * n + i - tax)}원</span>원금 ${won(a * n)}원 · 세전 이자 ${won(i)}원 · 세금 ${won(tax)}원 · 세후 이자 ${won(i - tax)}원`); } },
    wage: { html: `<label for="m">무엇을 넣을까요?</label><select id="m"><option value="h">시급 → 월급</option><option value="mo">월급 → 시급</option></select><div class="row"><div><label for="a">금액 (원)</label><input id="a" inputmode="numeric" value="10000"></div><div><label for="h">일주일 근무시간</label><input id="h" inputmode="decimal" value="40"></div></div>` + btns(),
      run() { const a = num("a"), h = num("h"); if (a === null || h === null || h <= 0) return show("금액과 근무시간을 넣어 주세요."); const ju = h >= 15 ? Math.min(h / 40 * 8, 8) : 0; const mh = Math.round((h + ju) * 365 / 7 / 12); const mhR = mh;
        const note = `월 ${(+mhR.toFixed(1))}시간 기준 (주휴 ${(+ju.toFixed(1))}시간 포함)`;
        if ($("m").value === "h") show(`월급 (세전)<span class="big">${won(a * mh)}원</span>${note}`); else show(`시급 (세전)<span class="big">${won(a / mh)}원</span>${note}`); } },
    count: { html: `<label for="x">글</label><textarea id="x" placeholder="글을 붙여 넣으면 바로 세어져요"></textarea><div class="out" id="out">0자</div>`,
      init() { const f = () => { const s = $("x").value; const no = s.replace(/\s/g, ""); const w = s.trim() ? s.trim().split(/\s+/).length : 0; const b3 = new TextEncoder().encode(s).length; let b2 = 0; for (const ch of s) b2 += ch.charCodeAt(0) > 127 ? 2 : 1; const lines = s ? s.split("\n").length : 0;
        show(`공백 포함<span class="big">${[...s].length.toLocaleString()}자</span>공백 제외 ${[...no].length.toLocaleString()}자 · 단어 ${w.toLocaleString()}개 · 줄 ${lines}줄<br>바이트 ${b3.toLocaleString()} (UTF-8) · ${b2.toLocaleString()} (한글 2바이트 기준)`); }; $("x").oninput = f; f(); } },
    keyword: { html: `<label for="x">글</label><textarea id="x" placeholder="글을 붙여 넣어 주세요"></textarea>` + btns(0, "뽑기"),
      STOP: new Set("그리고 그러나 하지만 그래서 또는 및 등 것 수 이 그 저 더 좀 잘 안 못 때 곳 중 위 수도 있다 있는 있어요 있습니다 합니다 했다 하는 하고 해서 해요 너무 정말 아주 매우 그냥 이런 저런 그런 우리 저는 제가 나는 내가 오늘 이번 정도 다시 모두 같은 없는 없다 위해 대한 통해 the a an and or of to in is are for on with".split(" ")),
      JOSA: /(으로부터|에서부터|이었다|였어요|이에요|에게서|으로서|으로써|에서는|에서도|까지는|부터는|이라고|라고|에게|에서|으로|부터|까지|처럼|보다|하고|이랑|랑|와|과|은|는|이|가|을|를|의|에|도|만|로|요)$/,
      run() { const s = $("x").value; if (!s.trim()) return show("글을 먼저 넣어 주세요."); const c = new Map();
        for (let w of s.toLowerCase().match(/[가-힣a-z0-9]+/g) || []) { if (/[가-힣]/.test(w) && w.length > 2) w = w.replace(this.JOSA, ""); if (w.length < 2 || this.STOP.has(w) || /^\d+$/.test(w)) continue; c.set(w, (c.get(w) || 0) + 1); }
        const top = [...c].sort((a, b) => b[1] - a[1]).slice(0, 20); if (!top.length) return show("뽑을 단어가 없어요.");
        show(`많이 나온 단어 (누르면 복사)<br>` + top.map(([w, n]) => `<span class="kw" data-w="${esc(w)}">${esc(w)} (${n})</span>`).join(""));
        document.querySelectorAll(".kw").forEach((k) => (k.onclick = () => navigator.clipboard && navigator.clipboard.writeText(k.dataset.w))); } },
    password: { html: `<label for="n">길이</label><select id="n"><option>8</option><option>12</option><option selected>16</option><option>20</option><option>24</option></select><label style="font-weight:400"><input type="checkbox" id="up" checked style="width:auto"> 대문자</label><label style="font-weight:400"><input type="checkbox" id="dg" checked style="width:auto"> 숫자</label><label style="font-weight:400"><input type="checkbox" id="sy" checked style="width:auto"> 특수문자</label>` + btns(0, "만들기"),
      run() { const sets = ["abcdefghijkmnopqrstuvwxyz"]; if ($("up").checked) sets.push("ABCDEFGHJKLMNPQRSTUVWXYZ"); if ($("dg").checked) sets.push("23456789"); if ($("sy").checked) sets.push("!@#$%^&*?-_");
        const all = sets.join(""), n = +$("n").value; let p = sets.map((s) => s[rnd(s.length)]); while (p.length < n) p.push(all[rnd(all.length)]); for (let i = p.length - 1; i > 0; i--) { const j = rnd(i + 1); [p[i], p[j]] = [p[j], p[i]]; }
        const pw = p.join(""); show(`새 비밀번호 (누르면 복사)<span class="big kw" id="pw" style="font-family:monospace">${esc(pw)}</span>이 비밀번호는 어디에도 보내거나 저장하지 않아요.`); $("pw").onclick = () => navigator.clipboard && navigator.clipboard.writeText(pw); } },
    nickname: { html: `<div class="row"><div><label for="w">어디에 쓸 이름?</label><select id="w"><option value="game">게임 닉네임</option><option value="shop">가게 이름</option><option value="pet">반려동물 이름</option></select></div><div><label for="v">분위기</label><select id="v"><option value="cool">멋있게</option><option value="cute">귀엽게</option><option value="fun">웃기게</option></select></div></div>` + btns(0, "만들기"),
      W: { cool: [["검은", "푸른", "은빛", "새벽", "붉은", "고요한", "별빛", "바람의", "잿빛", "황금"], ["늑대", "번개", "기사", "칼날", "매", "그림자", "용", "사냥꾼", "폭풍", "유성"]],
        cute: [["몽글", "말랑", "콩", "보송", "꼬마", "솜", "토실", "방울", "포근", "깜찍"], ["구름", "곰", "떡", "토끼", "콩이", "별", "푸딩", "감자", "도리", "냥이"]],
        fun: [["배고픈", "졸린", "출근하는", "월요일의", "느긋한", "엉뚱한", "치킨먹는", "야근하는", "방구석", "수상한"], ["감자", "고등어", "만두", "펭귄", "두부", "너구리", "호떡", "삼겹살", "오리", "참치"]] },
      SHOP: { cool: ["공방", "상점", "하우스", "랩", "스튜디오"], cute: ["가게", "상회", "하우스", "공방", "마켓"], fun: ["상회", "슈퍼", "식당", "본점", "연구소"] },
      run() { const v = $("v").value, w = $("w").value, [A, B] = this.W[v]; const out = new Set(); let guard = 0;
        while (out.size < 10 && guard++ < 200) { let n = A[rnd(A.length)] + B[rnd(B.length)]; if (w === "shop") n = A[rnd(A.length)] + B[rnd(B.length)] + " " + this.SHOP[v][rnd(5)]; if (w === "pet") n = (v === "cool" ? B : A)[rnd(10)].replace(/의$/, "") + (rnd(2) ? "이" : ""); out.add(n); }
        show(`이름 후보 (누를 때마다 새로 나와요)<br>` + [...out].map((x) => `<span class="kw">${esc(x)}</span>`).join("")); } },
    fortune: { html: `<label for="b">생일</label><input id="b" type="date" value="2000-03-14">` + btns(0, "보기"),
      S: ["오늘은 미뤄 둔 연락을 먼저 해 보세요. 반가운 답이 올 거예요.", "작은 정리 하나가 하루를 가볍게 해 줘요. 책상부터 치워 보세요.", "생각보다 일이 술술 풀리는 날이에요. 자신 있게 의견을 말해 보세요.", "오늘은 쉬어 가도 괜찮은 날이에요. 따뜻한 차 한 잔이 행운을 불러요.", "새로운 길로 걸어가 보세요. 뜻밖의 좋은 가게를 만날지도 몰라요.", "누군가의 작은 칭찬이 큰 힘이 되는 날이에요. 먼저 건네 보세요.", "계획에 없던 일이 생겨도 웃어넘기면 오히려 좋은 결과가 나와요.", "지갑을 열기 전에 한 번 더 생각하면 기분 좋게 하루를 마칠 수 있어요.", "오래된 친구에게 안부를 물어보세요. 좋은 소식이 들려요.", "오늘 배운 작은 것 하나가 나중에 크게 쓰일 거예요.", "점심 메뉴는 평소와 다르게 골라 보세요. 기분 전환이 돼요.", "일찍 잠자리에 들면 내일 더 좋은 일이 기다려요."],
      C: ["하늘색", "연두색", "노란색", "보라색", "주황색", "분홍색", "흰색", "남색"],
      run() { const b = $("b").value; if (!b) return show("생일을 골라 주세요."); const k = b.slice(5) + iso(today()); let h = 2166136261; for (const ch of k) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
        show(`${ymd(today())}의 이야기<br><b>${this.S[h % this.S.length]}</b><br>행운의 색 ${this.C[(h >>> 8) % this.C.length]} · 행운의 숫자 ${((h >>> 16) % 45) + 1}<br><span style="opacity:.75">재미로만 봐 주세요.</span>`); } },
    ladder: { html: `<label for="x">이름 (한 줄에 하나씩)</label><textarea id="x">민수\n지영\n현우\n서연</textarea><label for="n">당첨 인원</label><input id="n" inputmode="numeric" value="1">` + btns(0, "뽑기"),
      run() { const names = $("x").value.split("\n").map((s) => s.trim()).filter(Boolean); if (names.length < 2) return show("이름을 두 명 이상 넣어 주세요."); const n = Math.max(1, Math.min(names.length, Math.round(num("n") || 1)));
        for (let i = names.length - 1; i > 0; i--) { const j = rnd(i + 1); [names[i], names[j]] = [names[j], names[i]]; }
        show(`당첨<span class="big">${names.slice(0, n).map(esc).join(", ")}</span>전체 순서: ${names.map(esc).join(" → ")}`); } },
  };

  // 원 단위 칸 밑에 "1,000만 원"처럼 읽기 쉬운 금액을 보여 줌
  const korWon = (n) => { n = Math.floor(Math.abs(n)); if (!n) return "0원"; const jo = Math.floor(n / 1e12), eok = Math.floor(n % 1e12 / 1e8), man = Math.floor(n % 1e8 / 1e4), rest = n % 1e4;
    return [jo && jo.toLocaleString("ko-KR") + "조", eok && eok.toLocaleString("ko-KR") + "억", man && man.toLocaleString("ko-KR") + "만", rest && rest.toLocaleString("ko-KR")].filter(Boolean).join(" ") + "원"; };
  const moneyHints = () => box.querySelectorAll("label").forEach((lb) => {
    if (!/\(원\)/.test(lb.textContent)) return; const inp = document.getElementById(lb.htmlFor); if (!inp || inp.dataset.hint) return;
    inp.dataset.hint = "1"; const h = document.createElement("span"); h.className = "hint"; inp.insertAdjacentElement("afterend", h);
    const upd = () => { const v = parseFloat(String(inp.value).replace(/,/g, "")); h.textContent = isNaN(v) ? "" : (v < 0 ? "-" : "") + korWon(v); };
    inp.addEventListener("input", upd); upd(); });

  if (kind === "calc") {
    const u = UI[slug]; if (!u) return;
    box.innerHTML = u.html; if (u.init) u.init.call(u); moneyHints();
    const wire = () => { if ($("go")) $("go").onclick = () => u.run.call(u); if ($("reset")) $("reset").onclick = () => { box.innerHTML = u.html; if (u.init) u.init.call(u); moneyHints(); wire(); }; };
    wire();
    return;
  }

  // AI 도구
  const ph = box.dataset.ph || "";
  box.innerHTML = `<label for="q">무엇을 도와드릴까요?</label><textarea id="q" placeholder="${esc(ph)}"></textarea><div class="btns"><button class="btn" id="go">AI 실행</button><span class="left" id="left"></span></div><div class="out" id="out">결과가 여기에 나와요.</div><div class="btns" id="copyrow" hidden><button class="btn ghost" id="copy">답 복사하기</button></div><p class="small" style="margin:8px 0 0">AI가 답하는 도구라 한 사람당 하루 사용 횟수가 정해져 있어요. 이름, 전화번호, 주소 같은 개인정보는 넣지 마세요. 입력한 내용은 AI 회사가 서비스 개선에 쓸 수 있어요.</p>`;
  const useBtn = document.getElementById("use-example");
  if (useBtn) useBtn.onclick = () => { $("q").value = useBtn.dataset.text; $("q").focus(); window.scrollTo({ top: box.getBoundingClientRect().top + scrollY - 80, behavior: "smooth" }); };
  const setLeft = (n) => { if (typeof n === "number") $("left").textContent = n > 0 ? `오늘 ${n}번 남음` : "오늘은 다 썼어요"; };
  fetch("/api/left").then((r) => r.ok ? r.json() : null).then((d) => d && setLeft(d.left)).catch(() => {});
  $("go").onclick = async () => {
    const q = $("q").value.trim(); if (!q) return ($("out").textContent = "내용을 먼저 적어 주세요.");
    $("go").disabled = true; $("copyrow").hidden = true; $("out").textContent = "AI가 답을 쓰는 중이에요…";
    try { const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tool: name, input: q }) });
      const d = await r.json(); $("out").textContent = d.text ? d.text.replace(/\*\*|__|^#{1,6}\s*|^>\s?|^-{3,}\s*$/gm, "").trim() : "답을 받지 못했어요.";
      setLeft(d.left); if (r.ok && d.text) $("copyrow").hidden = false; }
    catch (e) { $("out").textContent = "잠시 후 다시 시도해 주세요."; }
    $("go").disabled = false;
  };
  $("copy").onclick = async () => { const t = $("out").textContent; try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); }
    $("copy").textContent = "복사했어요"; setTimeout(() => ($("copy").textContent = "답 복사하기"), 1500); };
})();
// 문의 메일 주소: 조각을 합쳐서 화면에만 보여 줌 (봇이 바로 긁어 가지 않게)
document.querySelectorAll(".mail").forEach(function (el) {
  var a = el.dataset.u + "@" + el.dataset.h;
  var link = document.createElement("a");
  link.href = "mailto:" + a; link.textContent = a;
  el.textContent = ""; el.appendChild(link);
});

// 홈 검색: 적은 낱말이 들어간 도구만 보여 줌
(function () {
  var f = document.getElementById("find"); if (!f) return;
  var cards = [].slice.call(document.querySelectorAll("section.cat a.tool")), secs = [].slice.call(document.querySelectorAll("section.cat"));
  var none = document.getElementById("find-none");
  f.addEventListener("input", function () {
    var q = f.value.trim().toLowerCase().replace(/\s+/g, " "), words = q ? q.split(" ") : [], hit = 0;
    cards.forEach(function (c) { var t = (c.textContent + " " + (c.dataset.k || "")).toLowerCase(); var ok = words.every(function (w) { return t.indexOf(w) >= 0; }); c.hidden = !ok; if (ok) hit++; });
    secs.forEach(function (s) { s.hidden = !!q && !s.querySelector("a.tool:not([hidden])"); });
    none.hidden = !q || hit > 0;
    [].forEach.call(document.querySelectorAll("section.pop, section.sisters"), function (s) { s.hidden = !!q; });
  });
  f.addEventListener("keydown", function (e) { if (e.key === "Enter") { var first = document.querySelector("section.cat a.tool:not([hidden])"); if (first && f.value.trim()) first.focus(); } });
})();

// 폰에서는 검색창 안내 글을 짧게
(function(){var f=document.getElementById("find");if(f&&window.matchMedia&&matchMedia("(max-width:640px)").matches)f.placeholder="도구 검색 (예: 이자, 번역)";})();
