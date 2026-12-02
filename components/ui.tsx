"use client";
import { useEffect, useRef } from "react";
import { status, tripSub } from "@/lib/domain/engine";
import type { Trip } from "@/lib/domain/types";
import { curTrip, useApp } from "@/lib/store";

/** 화면 한 장: 머리글 + 스크롤되는 본문 */
export function Frame({ head, children, id }: { head: React.ReactNode; children: React.ReactNode; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const depth = useApp((s) => s.stack.length);
  const tab = useApp((s) => s.tab);
  const t = useApp(curTrip);
  const fab = depth === 0 && tab === "plan" && !!t && status(t) !== "ended";
  // 새 화면으로 들어오면 맨 위부터
  useEffect(() => {
    ref.current?.scrollTo({ top: 0 });
  }, [depth, tab, id]);
  return (
    <>
      <header className="apphead">{head}</header>
      <main className={`content${fab ? " hasfab" : ""}`} ref={ref} id="content">
        {children}
      </main>
    </>
  );
}

export function Back({ label = "뒤로" }: { label?: string }) {
  const back = useApp((s) => s.back);
  return (
    <button className="back" onClick={back} aria-label={label}>
      ‹
    </button>
  );
}

export function Ttl({ title, sub }: { title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="ttl">
      <b>{title}</b>
      {sub && <small>{sub}</small>}
    </div>
  );
}

export function TripHead({ t, lab }: { t: Trip; lab?: string }) {
  const open = useApp((s) => s.openTripSwitch);
  return (
    <button className="ttl ttlbtn" onClick={open} aria-label="여행 바꾸기">
      <b>
        {t.city}
        {lab ? " " + lab : ""}
      </b>
      <small>{tripSub(t)}</small>
    </button>
  );
}

export function NoTrip({ what }: { what: string }) {
  const setTab = useApp((s) => s.setTab);
  return (
    <Frame head={<Ttl title={what} />}>
      <div className="card pre">
        <p style={{ margin: "0 0 12px" }}>진행 중이거나 다가오는 여행이 없어요.</p>
        <button className="btn tag" onClick={() => setTab("plan")}>
          여행 만들기
        </button>
      </div>
    </Frame>
  );
}

/** role=button 인 div에 Enter/Space 동작 */
export const pressable = (fn: () => void) => ({
  role: "button" as const,
  tabIndex: 0,
  onClick: fn,
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  },
});

export const Sec = ({ children, n, first, id }: { children: React.ReactNode; n?: React.ReactNode; first?: boolean; id?: string }) => (
  <div className="sec" id={id} style={first ? { marginTop: 4 } : undefined}>
    {children} {n !== undefined && <span>{n}</span>}
  </div>
);
