import { loadPrototypeHtml } from "@/lib/prototype";

// 빌드할 때 한 번 만들어 정적으로 내보낸다(서버리스에서도 파일 읽기 없음)
export const dynamic = "force-static";

export async function GET() {
  const html = await loadPrototypeHtml();
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
