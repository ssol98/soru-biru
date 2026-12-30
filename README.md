# PJ패스 (구 소루비루)

P형 여행자를 위한 여행 계획 앱 아이디어. 가고 싶은 곳을 순서 없이 담으면 앱이 날짜·시간대·동선으로 정리해 준다.

## 구성
- `prototype/index.html` — 시연 프로토타입(단일 HTML, 브라우저로 바로 열림). 화면 표기는 아직 '툭툭'.
  - 시연 탭: v11 (일정 / 여행 정보 / 추억 / 마이)
  - 와이어프레임 · 메뉴 구조도 · 데이터 구조 탭: v5 기준 (v6~v11 미반영)
- `slides/` — 아이디어 공유 발표(Claude Slides 원본, 15장). 이미지(`/_blob/...`)는 Claude 아티팩트에 올라가 있어 이 저장소에는 없음.

## 제품 앱 (Next.js)
시연 프로토타입의 기획을 React 컴포넌트로 옮긴 실제 앱입니다. 폰에서는 화면 전체, 큰 화면에서는 가운데 폰 폭으로 보입니다.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

| 위치 | 내용 |
|---|---|
| `lib/domain/data.ts` | 마스터 데이터(장소·항공편·좌표·환율·현지 정보) — **시연용 더미**, 실제 API로 바꿀 자리 |
| `lib/domain/engine.ts` | 일정 엔진: J처럼 정리(자동 배치), 확인할 것, 이동 시간, 가는 길 역계산, 숙소 지역 추천, 경비 추정 |
| `lib/domain/seed.ts` | 시작 데이터(오사카 2박 3일 + 지난 여행 2개) |
| `lib/store.ts` | 상태·동작(zustand + immer). 여행·내 장소·내 정보는 기기(localStorage)에 저장 |
| `components/App.tsx` | 하단 메뉴(일정·여행 정보·추억·마이), 담기 버튼, 시트, 토스트 |
| `components/screens/*` | 화면: 일정, 여행 정보, 추억, 마이, 장소, 담기, 가는 길, 뼈대 만들기, 메인 여행지, 숙소, 경비, 지난 여행 |
| `components/sheets/Sheets.tsx` | 여행 바꾸기, 후보 고르기, 날짜 고르기, 지출 기록, 추억 남기기, 다시 정리 확인 |

- [마이] › 시연 설정에서 '지금 시각'(여행 전·여행 중·여행 후)과 시작 데이터를 바꿀 수 있습니다.
- `/prototype` — 기획 시연 HTML 원본(v11, 와이어프레임·메뉴 구조도·데이터 구조 탭 포함)

## 원본 링크 (비공개)
- 시연: https://claude.ai/artifact/N8Q1KxXbsqBK9XJgXUYmNU
- 발표: https://claude.ai/artifact/4XUVaUfBZNkNuSo9bF5A2U

데이터(장소·항공편·좌표·환율)는 모두 더미입니다.

## 구글 지도·장소 연동

키를 넣으면 실제 데이터로, 없으면 시연용 더미로 동작한다.

| 환경 변수 | 쓰는 곳 | 켜야 할 API | 키 제한 |
|---|---|---|---|
| `GOOGLE_MAPS_API_KEY` | 서버 (`/api/places/search`, `/api/places/photo`, `/api/geocode`) | Places API (New) | API 제한: Places API (New) |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | 브라우저 (일정 탭 동선 지도) | Maps JavaScript API | 웹사이트 제한: `localhost:3000/*`, 배포 도메인 |

- 로컬: `.env.example`을 `.env.local`로 복사해 값을 넣는다.
- Vercel: Project Settings › Environment Variables에 두 값을 넣고 다시 배포한다.
- 실제 데이터로 바뀌는 것: 담기·메인 여행지 검색, 장소 사진·평점·주소·구글 지도 링크, 숙소·출발지·내 장소 주소 → 좌표, 일정 탭 동선 지도.
- 그대로 더미인 것: 인스타·블로그 링크 속 장소, 항공편 조회, 환율·가격.
