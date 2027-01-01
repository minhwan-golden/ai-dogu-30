// Cloudflare Pages용: /api/* 요청을 Worker(ai-dogu)로 넘겨요.
// Pages 설정 > 바인딩에서 서비스 바인딩 이름 API → Worker ai-dogu 를 연결해야 해요.
// AI 키와 하루 사용 횟수 세기는 모두 Worker 쪽에 있어요.
export async function onRequest({ request, env }) {
  if (!env.API) {
    return new Response(JSON.stringify({ error: "서버 연결 설정이 아직 안 됐어요." }), {
      status: 503, headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
  return env.API.fetch(request);
}
