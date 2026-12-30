"use client";
import dynamic from "next/dynamic";
import { Splash } from "@/components/Splash";

// 기기에 저장된 데이터로 그리므로 서버 렌더링 없이 브라우저에서만 그린다
const App = dynamic(() => import("@/components/App"), {
  ssr: false,
  loading: () => (
    <div className="screen">
      <div className="loading">PJ패스</div>
    </div>
  ),
});

export default function Page() {
  return (
    <>
      <App />
      <Splash />
    </>
  );
}
