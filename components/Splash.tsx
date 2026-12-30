"use client";
/**
 * 앱을 켤 때 한 번 보여 주는 시작 화면 (디자인 시스템 '맑은 날 패스' · 메인 컨셉 B 짐 태그).
 * 파란 하늘에서 연노랑 수하물 태그(FROM P · 즉흥 → TO J · 계획)가 내려와 흔들리고 로고·문구가 뜬다.
 * 탭하면 바로 넘어가고, 같은 탭(세션)에서 다시 열 땐 생략한다. 움직임 줄이기 설정이면 애니메이션 없이 짧게.
 */
import { useEffect, useState } from "react";

const KEY = "sorubiru-splash";
const DUR = 2400;
const CLOUDS = [
  { l: "8%", t: "14%", w: 60, s: 0.2 },
  { l: "64%", t: "20%", w: 84, s: 0.4 },
  { l: "12%", t: "90%", w: 72, s: 0.6 },
];

export function Splash() {
  // 서버에서도 그려 첫 화면부터 바로 보이게 한다. 이미 본 세션이면 <head>의 스크립트가 html에 클래스를 달아 CSS로 숨긴다.
  const [phase, setPhase] = useState<"show" | "out" | "gone">("show");

  useEffect(() => {
    if (phase !== "show") return;
    try {
      if (sessionStorage.getItem(KEY)) return setPhase("gone");
      sessionStorage.setItem(KEY, "1");
    } catch {}
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setPhase("out"), calm ? 900 : DUR);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== "out") return;
    const t = setTimeout(() => setPhase("gone"), 420);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === "gone") return null;
  return (
    <div
      className={`splash ${phase === "out" ? "out" : ""}`}
      onClick={() => setPhase("out")}
      role="img"
      aria-label="PJ패스"
    >
      {CLOUDS.map((c, i) => (
        <i
          key={i}
          className="sp-cloud"
          aria-hidden="true"
          style={{ left: c.l, top: c.t, width: c.w, animationDelay: `${c.s}s` }}
        />
      ))}
      <div className="sp-mark">
        <div className="sp-hang" aria-hidden="true">
          <div className="sp-sw">
            <div className="sp-str" />
            <div className="sp-tag">
              <small>FROM</small>
              <b>P · 즉흥</b>
              <hr />
              <small>TO</small>
              <b>J · 계획</b>
              <div className="sp-bar" />
            </div>
          </div>
        </div>
        <div className="sp-txt">
          <h1>PJ패스</h1>
          <p>P가 던지면, J처럼 짜 줄게요.</p>
        </div>
      </div>
    </div>
  );
}
