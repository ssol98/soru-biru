"use client";
/**
 * 앱을 켤 때 한 번 보여 주는 시작 화면 (디자인 시스템 '맑은 날 패스').
 * 연노랑 바탕에서 파란 스위치의 손잡이가 P → J로 넘어가고 로고·문구가 뜬다.
 * 탭하면 바로 넘어가고, 같은 탭(세션)에서 다시 열 땐 생략한다. 움직임 줄이기 설정이면 애니메이션 없이 짧게.
 */
import { useEffect, useState } from "react";

const KEY = "sorubiru-splash";
const DUR = 2200;
const DOTS = [
  { l: "14%", t: "18%", d: 16, c: "#3F6FE8", o: 0.25, s: 0.2 },
  { l: "82%", t: "23%", d: 12, c: "#FFFFFF", o: 0.9, s: 0.35 },
  { l: "18%", t: "80%", d: 12, c: "#FFFFFF", o: 0.9, s: 0.5 },
  { l: "78%", t: "84%", d: 18, c: "#3F6FE8", o: 0.2, s: 0.3 },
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
    <div className={`splash ${phase === "out" ? "out" : ""}`} onClick={() => setPhase("out")} role="img" aria-label="PJ패스">
      {DOTS.map((d, i) => (
        <i
          key={i}
          className="sp-dot"
          aria-hidden="true"
          style={{ left: d.l, top: d.t, width: d.d, height: d.d, background: d.c, animationDelay: `${d.s}s`, ["--o" as string]: d.o }}
        />
      ))}
      <div className="sp-mark">
        <div className="sp-pj" aria-hidden="true">P → J</div>
        <div className="sp-tog" aria-hidden="true">
          <b className="p">P</b>
          <div className="sp-knob">
            <span>J</span>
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
