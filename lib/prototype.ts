import { readFile } from "node:fs/promises";
import path from "node:path";

/** 시연 HTML 원본(아티팩트에서 받은 파일). 새 버전은 이 파일만 덮어쓰면 된다. */
const SOURCE = path.join(process.cwd(), "prototype", "index.html");

const SITE_TITLE = "소루비루 · 여행 플래너 시연";
const SITE_DESC = "가고 싶은 곳만 던지면 J처럼 짜 주는 P형 여행자용 여행 앱 — 시연 프로토타입(더미 데이터)";

/**
 * 실제 폰(좁은 화면)에서는 폰 프레임·가짜 상태바·문서 탭을 걷어내고
 * 앱 화면이 화면 전체를 쓰게 한다. 데모 장치(사용자 상태·지금 시각)는 앱 아래로.
 */
const MOBILE_CSS = `<style id="mobile-fit">
@media (max-width: 520px) {
  .wrap { padding: 0 !important; }
  .top { display: none; }
  .demo-wrap { display: block; }
  .phone { width: 100%; height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)); border-radius: 0; padding: 0; background: none; }
  .screen { border-radius: 0; }
  .screen .status { display: none; }
  .screen .apphead { padding-top: 10px; }
  .demo { width: auto; margin: 16px; }
}
</style>`;

/**
 * 아티팩트 내보내기 HTML은 <title>·폰트 <link>가 <body> 안에 들어가 있고
 * charset·lang이 비어 있다. 원본은 그대로 두고, 내보낼 때만 <head>로 정리한다.
 */
export async function loadPrototypeHtml(): Promise<string> {
  let html = await readFile(SOURCE, "utf8");

  // body 안에 있던 head 성격 태그를 뽑아 head로 옮긴다
  const moved: string[] = [];
  html = html.replace(
    /<title>[\s\S]*?<\/title>\s*|<meta name="claude:[^>]*>\s*|<link rel="(?:preconnect|stylesheet)"[^>]*>\s*/g,
    (tag) => {
      if (tag.startsWith("<link")) moved.push(tag.trim());
      return "";
    },
  );

  const head = [
    '<meta charset="utf-8">',
    `<title>${SITE_TITLE}</title>`,
    `<meta name="description" content="${SITE_DESC}">`,
    '<meta name="theme-color" content="#ECEFF2" media="(prefers-color-scheme: light)">',
    '<meta name="theme-color" content="#0F1419" media="(prefers-color-scheme: dark)">',
    `<meta property="og:title" content="${SITE_TITLE}">`,
    `<meta property="og:description" content="${SITE_DESC}">`,
    '<meta property="og:type" content="website">',
    '<link rel="icon" href="/icon.svg" type="image/svg+xml">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    ...moved,
  ].join("\n");

  html = html
    .replace(/<meta charset=utf8>/i, "")
    .replace('<div class="wrap">', `${MOBILE_CSS}\n<div class="wrap">`)
    .replace(/<html>/i, '<html lang="ko">')
    .replace(/<head>/i, `<head>\n${head}\n`)
    // 화면 머리글의 가제를 현재 이름으로
    .replace(/<h1>툭툭 여행 플래너<\/h1>/, "<h1>소루비루 여행 플래너</h1>");

  return html;
}
