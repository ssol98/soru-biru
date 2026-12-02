"use client";
import { B } from "@/lib/domain/data";
import { dayOpen, days, memCount, memOf, memPlaces, P, status } from "@/lib/domain/engine";
import type { DayInfo, Memory, Photo, Trip } from "@/lib/domain/types";
import { curTrip, useApp } from "@/lib/store";
import { Frame, NoTrip, TripHead } from "../ui";

export const tileBg = (p: Photo) => (p.url ? `url('${p.url}')` : p.g);

const Thumbs = ({ m }: { m: Memory | null }) =>
  m && m.ph.length ? (
    <div className="thumbs">
      {m.ph.map((p, i) => (
        <i key={i} style={{ backgroundImage: tileBg(p) }} />
      ))}
    </div>
  ) : null;

/** 하루치 추억 카드. ro = 지난 여행 기록(읽기 전용) */
export function MemDay({ t, x, ro }: { t: Trip; x: DayInfo; ro?: boolean }) {
  const memOpen = useApp((s) => s.memOpen);
  const open = ro || dayOpen(t, x.d),
    dm = memOf(t, "d", x.d),
    its = memPlaces(t, x.d);
  return (
    <div className={`card mday ${open ? "" : "lock"}`}>
      <div className="dh" style={{ marginBottom: 6 }}>
        <b style={{ fontSize: 18 }}>{x.d}일차</b>
        <span>
          {x.date} {x.dow}
        </span>
        {!ro && open && (
          <button className="mini" style={{ marginLeft: "auto" }} onClick={() => memOpen("d", x.d)}>
            {dm ? "이날 기록 수정" : "+ 이날 한 줄"}
          </button>
        )}
      </div>
      {dm && (dm.memo || dm.ph.length) ? (
        <>
          <div style={{ fontSize: 14 }}>{dm.memo}</div>
          <Thumbs m={dm} />
        </>
      ) : !open ? (
        <div style={{ fontSize: 13, color: "var(--muted)" }}>이날이 되면 사진과 메모를 남길 수 있어요.</div>
      ) : null}
      {its.map((it) => {
        const m = memOf(t, "p", it.uid);
        if (ro && !m) return null;
        return (
          <div className="mrowx" key={it.uid}>
            <div className="nm">
              <b>
                {it.main ? "★ " : ""}
                {P(it).name}
              </b>
              <small>
                {B(it.block!).n} · {P(it).area}
              </small>
              {m?.memo && <div className="memo">{m.memo}</div>}
              <Thumbs m={m} />
            </div>
            {!ro && open && (
              <button className="mini" onClick={() => memOpen("p", it.uid)}>
                {m ? "수정" : "+ 남기기"}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function MemoryScreen() {
  const t = useApp(curTrip);
  if (!t) return <NoTrip what="추억" />;
  const mc = memCount(t);
  return (
    <Frame head={<TripHead t={t} lab="추억" />}>
      <div className="stats">
        <div className="card">
          <b>{mc.ph}</b>
          <span>사진</span>
        </div>
        <div className="card">
          <b>{mc.memo}</b>
          <span>메모</span>
        </div>
      </div>
      {status(t) === "up" && (
        <div className="card notice" style={{ margin: "0 0 12px" }}>
          <span>여행이 시작되면 장소마다 사진과 한 줄 메모를 남길 수 있어요. 여행이 끝나면 [마이] › 내 여행 기록에 그대로 보관돼요.</span>
        </div>
      )}
      {days(t).map((x) => (
        <MemDay key={x.d} t={t} x={x} />
      ))}
    </Frame>
  );
}
