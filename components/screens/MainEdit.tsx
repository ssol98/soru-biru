"use client";
import { range } from "@/lib/domain/engine";
import { curTrip, useApp } from "@/lib/store";
import { Back, Frame, Ttl } from "../ui";
import { MainDayUI } from "./Setup";

export function MainEditScreen({ d }: { d: number }) {
  const t = useApp(curTrip)!;
  return (
    <Frame head={<><Back /><Ttl title={`${d}일차 메인 여행지`} sub={`${t.city} · ${range(t)}`} /></>}>
      <MainDayUI t={t} d={d} />
      <p className="hint">메인은 [J처럼 정리하기]를 다시 해도 자리가 바뀌지 않아요. 담은 곳은 메인 주변으로 채워져요.</p>
    </Frame>
  );
}
