# AI 도구함 30

## 들어 있는 것
- public/index.html : 사이트 페이지 (도구 30개, 광고 자리)
- server.js : AI 서버 (설치할 것 없음, Node 18 이상)

## 무료 키 받기 (카드 필요 없음)
1. 구글 계정으로 https://aistudio.google.com 접속
2. Get API key → Create API key 누르기
3. 나온 키를 복사해 두기 (남에게 보여 주지 말 것)

## 내 컴퓨터에서 켜 보기
- 윈도우(PowerShell): `$env:GEMINI_API_KEY="내키"; node server.js`
- Mac/리눅스: `GEMINI_API_KEY=내키 node server.js`
- 브라우저에서 http://localhost:3000 열기
- 키 없이 켜면 도구를 눌렀을 때 "준비 중"이라고 나와요

## 무료로 쓸 때 알아 둘 것
- 무료 한도는 구글이 정하고 바뀔 수 있어요. AI Studio의 사용량 화면에서 내 한도를 확인하고, 그보다 낮게 GLOBAL_DAILY_LIMIT를 맞추세요 (기본 1000)
- 한도를 넘으면 그날은 "무료 사용량이 다 찼어요"라고 나오고 요금은 안 나가요
- 무료 등급에서는 방문자가 입력한 내용을 구글이 서비스 개선에 쓸 수 있어요. 그래서 페이지에 개인정보를 넣지 말라는 안내를 넣어 뒀어요
- 1분에 2명이 계속 들어오면 하루 사용량이 무료 한도를 넘을 수 있어요. 그때는 유료로 바꾸거나 PROVIDER=claude 로 Claude를 쓸 수 있어요

## 사용 제한
- 한 사람(IP)당 하루 10회: `DAILY_LIMIT=10`
- 사이트 전체 하루 1000회: `GLOBAL_DAILY_LIMIT=1000`
- 답 길이 상한: `MAX_TOKENS=800`
- 실패한 요청은 횟수에서 빠지고, 한국 시간 자정에 초기화돼요. 서버를 다시 켜면 0부터 다시 세요

## 인터넷에 올리기
Render, Railway, Fly.io처럼 Node 서버를 돌려 주는 곳에 이 폴더를 올리고,
환경 변수에 GEMINI_API_KEY를 넣으면 돼요. 시작 명령은 `node server.js`.
API 키는 절대 index.html에 넣지 마세요.

## 광고 붙이기
애드센스 승인을 받은 뒤 index.html의 "광고 자리" 칸을 받은 광고 코드로 바꾸면 돼요.
승인에는 개인정보처리방침, 이용약관, 문의 페이지가 보통 필요해요.

## 페이지 고치기 (2026-12-31 추가)
- 도구 내용(설명, 예시, 사용 순서)은 `site/data.js`, 계산기 예시는 `site/examples.js`에 있어요.
- 고친 뒤 `node build.js`를 실행하면 `public/index.html`, `public/tools/*.html`, `sitemap.xml`이 새로 만들어져요.
- 계산기(생활·돈·글자·재미)는 AI를 쓰지 않고 브라우저에서 계산해요(`public/app.js`). AI 도구만 하루 사용 횟수 제한이 있어요.
- 도메인을 연결하면 `SITE_URL=https://내주소 node build.js`로 사이트맵 주소를 바꿔 주세요.

## 광고 켜기 (애드센스 승인 후)
- 기본은 광고가 꺼져 있고, 페이지에 광고 코드가 전혀 들어가지 않아요.
- 승인 후 `SHOW_ADS=true ADSENSE_CLIENT=ca-pub-내번호 node build.js`로 다시 빌드해서 올리면 광고가 켜져요. (설정 위치: build.js 위쪽 `SHOW_ADS`)

## Cloudflare Workers로 올리기 (잠들지 않는 무료 서버)
- 설정 파일: `wrangler.toml`, 서버 코드: `worker/index.js` (Render용 `server.js`와 하는 일이 같아요).
- 하루 사용 횟수는 Durable Object(무료)에 저장해요.
- Cloudflare 대시보드 > Workers & Pages > Create > Import a repository에서 이 GitHub 저장소를 고르면 자동으로 배포돼요.
- Settings > Variables and Secrets에 `GEMINI_API_KEY`를 Secret으로 넣어 주세요.
- 도구 내용을 고치면 `node build.js`로 페이지와 `worker/tools.json`을 다시 만든 뒤 올려 주세요.

## 광고 자리
- 도구 페이지: "어떤 상황에서 쓰나요?" 아래와 "사용 전 알아 두세요" 아래. 도구 버튼과 결과 칸 바로 옆에는 두지 않아요(잘못 누르기 방지).
- 메인: 첫 분류 목록 아래와 다섯째 분류 목록 아래.
- `SHOW_ADS=true ADSENSE_CLIENT=ca-pub-번호 node build.js`로 켜면 `public/ads.txt`도 함께 만들어져요.
