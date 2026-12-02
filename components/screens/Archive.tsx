"use client";
import { BLOCKS, CAT, ECAT } from "@/lib/domain/data";
import { days, inBlock, lodgName, memCount, memOf, memPlaces, P, preSum, range, spentSum, sumKRW, won } from "@/lib/domain/engine";
import { useApp } from "@/lib/store";
import { Back, Frame, Sec, Ttl } from "../ui";
import { MemDay } from "./Memory";

export function ArchiveScreen({ id }: { id: string }) {
  const t = useApp((s) => s.trips.find((x) => x.id === id));
  if (!t) return null;
  const pl = t.items.filter((i) => i.status === "plan"),
    ps = t.items.filter((i) => i.status === "pass");
  const tot = spentSum(t),
    pre = preSum(t);
  const bc = ECAT.map((k) => ({ k, v: sumKRW(t.exp.filter((e) => e.cat === k)) }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v);
  const mc = memCount(t);
  return (
    <Frame head={<><Back /><Ttl title={t.city} sub={`${range(t)} · 지난 여행`} /></>}>
      <div className="stats">
        <div className="card">
          <b>{pl.length}</b>
          <span>다녀온 곳</span>
        </div>
        <div className="card">
          <b>{ps.length}</b>
          <span>못 간 곳</span>
        </div>
      </div>
      {t.lodg[0] && (
        <p className="lodg" style={{ margin: "0 0 10px" }}>
          숙소 <b>{lodgName(t.lodg[0])}</b>
        </p>
      )}
      {days(t).map((x) => {
        const rows = BLOCKS.map((bl) => {
          const l = inBlock(t, x.d, bl.k);
          return l.length ? (
            <div className="arow" style={{ ["--bc" as string]: bl.c }} key={bl.k}>
              <span className="bn">{bl.n}</span>
              <span>{l.map((i) => P(i).name).join(" · ")}</span>
            </div>
          ) : null;
        }).filter(Boolean);
        return (
          <div className="card" style={{ padding: "12px 14px", marginBottom: 8 }} key={x.d}>
            <div className="dh" style={{ marginBottom: 4 }}>
              <b style={{ fontSize: 18 }}>{x.d}일차</b>
              <span>
                {x.date} {x.dow}
              </span>
            </div>
            {rows.length ? rows : <div style={{ fontSize: 13, color: "var(--muted)" }}>기록 없음</div>}
          </div>
        );
      })}
      {t.exp.length > 0 && (
        <>
          <Sec>경비</Sec>
          <div className="card fld">
            <div className="big" style={{ fontFamily: "var(--f-mono)", fontSize: 22, fontWeight: 600 }}>
              {won(tot)}
            </div>
            <small>
              미리 낸 돈 {won(pre)} · 현지에서 {won(tot - pre)} · 하루 평균 {won((tot - pre) / days(t).length)}
            </small>
            {bc.map((x) => (
              <div className="cbar" key={x.k}>
                <span>{x.k}</span>
                <span className="tr">
                  <i style={{ width: `${(x.v / bc[0].v) * 100}%` }} />
                </span>
                <b>{won(x.v)}</b>
              </div>
            ))}
          </div>
        </>
      )}
      {(mc.ph > 0 || mc.memo > 0) && (
        <>
          <Sec n={`사진 ${mc.ph} · 메모 ${mc.memo}`}>추억</Sec>
          {days(t).map((x) => {
            const has = memOf(t, "d", x.d) || memPlaces(t, x.d).some((i) => memOf(t, "p", i.uid));
            return has ? <MemDay key={x.d} t={t} x={x} ro /> : null;
          })}
        </>
      )}
      {ps.length > 0 && (
        <>
          <Sec>못 간 곳</Sec>
          <div className="plist">
            {ps.map((i) => (
              <div className="card pitem" key={i.uid}>
                <div className="nm">
                  <b>{P(i).name}</b>
                  <small>
                    {CAT[P(i).cat]} · {P(i).area}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      <p className="hint" style={{ marginTop: 12 }}>
        지난 여행은 기록으로만 볼 수 있어요.
      </p>
    </Frame>
  );
}
