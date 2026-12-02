# 소루비루 (가제)

P형 여행자를 위한 여행 계획 앱 아이디어. 가고 싶은 곳을 순서 없이 담으면 앱이 날짜·시간대·동선으로 정리해 준다.

## 구성
- `prototype/index.html` — 시연 프로토타입(단일 HTML, 브라우저로 바로 열림). 화면 표기는 아직 '툭툭'.
  - 시연 탭: v11 (일정 / 여행 정보 / 추억 / 마이)
  - 와이어프레임 · 메뉴 구조도 · 데이터 구조 탭: v5 기준 (v6~v11 미반영)
- `slides/` — 아이디어 공유 발표(Claude Slides 원본, 15장). 이미지(`/_blob/...`)는 Claude 아티팩트에 올라가 있어 이 저장소에는 없음.

## 실행 (Next.js 서버)
`/`에서 시연 HTML을 그대로 내보냅니다. 폰 화면(520px 이하)에서는 폰 프레임·문서 탭 없이 앱이 화면 전체를 씁니다.

```bash
npm install
npm run dev      # 개발: http://localhost:3000
npm run build && npm start   # 운영 모드
```

- `prototype/index.html` — 시연 원본. 아티팩트 새 버전을 받으면 이 파일만 덮어쓰면 됩니다.
- `lib/prototype.ts` — 내보낼 때 `<head>` 정리(제목·설명·OG·아이콘·lang), 폰 전체 화면 CSS 주입
- `app/route.ts` — `/` (빌드 때 정적 생성) · `app/healthz/route.ts` — 상태 확인

## 원본 링크 (비공개)
- 시연: https://claude.ai/artifact/N8Q1KxXbsqBK9XJgXUYmNU
- 발표: https://claude.ai/artifact/4XUVaUfBZNkNuSo9bF5A2U

데이터(장소·항공편·좌표·환율)는 모두 더미입니다.
