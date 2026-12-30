import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PJ패스",
  description: "가고 싶은 곳만 던지면 J처럼 짜 주는 P형 여행자용 여행 앱",
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }], apple: "/icon.svg" },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "PJ패스", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFBEA" },
    { media: "(prefers-color-scheme: dark)", color: "#0F1730" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Jua&family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap"
        />
        {/* 같은 세션에서 다시 열면 시작 화면 생략 (그리기 전에 판단해 깜빡임 없음) */}
        <script dangerouslySetInnerHTML={{ __html: `try{sessionStorage.getItem("sorubiru-splash")&&document.documentElement.classList.add("seen")}catch(e){}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
