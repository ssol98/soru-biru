"use client";
import { useState } from "react";
import { B, BLOCKS, CAT } from "@/lib/domain/data";
import {
  blocked, curOf, dayOpen, days, fmt, mainsOf, memOf, nextBlock, P, placeExp, priceOf, RO, seq, startLodg, sumKRW, transfer, won,
} from "@/lib/domain/engine";
import type { Node } from "@/lib/domain/types";
import { curTrip, useApp } from "@/lib/store";
import { photoSrc } from "@/lib/google/client";
import { Back, Frame, Ttl } from "../ui";

export function PlaceScreen({ u }: { u: number }) {
  const t = useApp(curTrip)!;
  const A = useApp.getState();
  const it = t.items.find((i) => i.uid === u);
  const bl0 = it?.block ? B(it.block) : null;
  const [tin, setTin] = useState(it?.time || (bl0 ? String(bl0.s).padStart(2, "0") + ":00" : "09:00"));
  if (!it || it.status !== "plan")
    return (
      <Frame head={<><Back /><Ttl title="장소" /></>}>
        <div className="empty">이 장소는 지금 일정에 없어요.</div>
      </Frame>
    );
  const p = P(it),
    x = days(t)[it.day! - 1],
    sq = seq(t, it.day!),
    i = sq.findIndex((s) => s.it?.uid === it.uid),
    nbk = nextBlock(t, it.day!, it.block!),
    bl = B(it.block!);
  const sl = startLodg(t, it.day!);
  const prev: Node | null = i > 0 ? (sq[i - 1].fx ? { fx: sq[i - 1].fx! } : { it: sq[i - 1].it! }) : sl ? { lodg: sl } : null;
  const full = mainsOf(t, it.day!).length >= 2;
  const pe = placeExp(t, it.pid);
  const m = memOf(t, "p", it.uid);
  const c = curOf(t);
  return (
    <Frame head={<><Back /><Ttl title="장소" sub={`${it.day}일차 · ${x.date} ${x.dow}`} /></>} id={"p" + u}>
      <div className="ph">
        {p.photo && <img className="gphoto" src={photoSrc(p.photo, 800)} alt="" loading="lazy" />}
        <h2>{p.name}</h2>
        <p>
          {CAT[p.cat]} · {p.area} · 머무는 시간 {p.dur}분
          {p.rating ? ` · ★${p.rating.toFixed(1)}${p.nrat ? ` (${p.nrat.toLocaleString()})` : ""}` : ""}
        </p>
        {p.addr && <p className="gaddr">{p.addr}</p>}
        {p.gmap && (
          <a className="mini glink" href={p.gmap} target="_blank" rel="noreferrer">
            구글 지도에서 보기
          </a>
        )}
      </div>
      <div className="card fld">
        <div className="lb">들어간 자리</div>
        <div>
          <span className="where" style={{ background: bl.c }}>
            {it.day}일차 {bl.n}
          </span>{" "}
          <span style={{ fontSize: 13, color: "var(--muted)", marginLeft: 6 }}>{prev ? "오는 길 · " + transfer(prev, { it }) : "그날 첫 일정"}</span>
        </div>
      </div>
      <div className="card fld">
        <div className="lb">시간대</div>
        <div className="chips" role="radiogroup" aria-label="시간대">
          {BLOCKS.map((b) => (
            <button key={b.k} role="radio" aria-checked={b.k === it.block} disabled={blocked(t, it.day!, b.k)} onClick={() => A.setBlock(it.uid, b.k)}>
              {b.n}
            </button>
          ))}
        </div>
        <small>같은 날 다른 시간대로 옮겨요. 줄 그은 시간대는 고정 일정이나 도착 전·출발 후예요.</small>
      </div>
      <div className="card fld">
        <div className="lb">상세 시간 (선택)</div>
        <div className="tedit">
          <input type="time" step={600} value={tin} onChange={(e) => setTin(e.target.value)} aria-label="상세 시간" />
          <button className="mini" onClick={() => A.setTime(it.uid, tin)}>
            넣기
          </button>
          {it.time && (
            <button className="mini" onClick={() => A.setTime(it.uid, "")}>
              지우기
            </button>
          )}
        </div>
        <small>{it.time ? `지금 ${it.time}로 정해져 있어요.` : "안 넣으면 시간대 안에서 순서대로만 보여요."}</small>
      </div>
      <div className="card fld">
        <div className="lb">메인 여행지</div>
        <button className="mini" disabled={full} onClick={() => A.toMain(it.uid)}>
          ★ 이날 메인으로 정하기
        </button>
        <small>{full ? "이날은 메인이 이미 2곳이에요." : "메인은 다시 정리해도 자리가 바뀌지 않아요."}</small>
      </div>
      <div className="card fld">
        <div className="lb">이곳에서 쓴 돈</div>
        {pe.length ? (
          <>
            <b style={{ fontFamily: "var(--f-mono)" }}>{won(sumKRW(pe))}</b>{" "}
            <small style={{ display: "inline" }}>
              {pe.length}건 · 예상 {fmt(priceOf(t, p), c)}
            </small>
          </>
        ) : (
          <small style={{ margin: 0 }}>아직 기록이 없어요 · 예상 {fmt(priceOf(t, p), c)}</small>
        )}
        <div style={{ marginTop: 8 }}>
          <button className="mini" onClick={() => A.exNew(String(it.day), it.pid)}>
            + 지출 기록
          </button>
        </div>
      </div>
      <div className="card fld">
        <div className="lb">추억</div>
        {!dayOpen(t, it.day!) ? (
          <small style={{ margin: 0 }}>이날이 되면 사진과 메모를 남길 수 있어요.</small>
        ) : (
          <>
            {m ? (
              <div style={{ fontSize: 13 }}>
                {m.memo}
                {m.ph.length ? ` · 사진 ${m.ph.length}장` : ""}
              </div>
            ) : (
              <small style={{ margin: 0 }}>아직 남긴 게 없어요.</small>
            )}
            <div style={{ marginTop: 8 }}>
              <button className="mini" onClick={() => A.memOpen("p", it.uid)}>
                {m ? "추억 수정" : "+ 사진 · 메모 남기기"}
              </button>
            </div>
          </>
        )}
      </div>
      <div className="acts">
        <button className="btn" disabled={!nbk} onClick={() => A.defer(it.uid)}>
          {nbk ? RO(B(nbk).n) + " 미루기" : "그날 마지막 시간대라 미룰 수 없어요"}
        </button>
        <button className="btn line" onClick={() => A.askDay(it.uid, "move")}>
          다른 날로 넘기기
        </button>
        <button className="btn danger" onClick={() => A.pass(it.uid)}>
          이번엔 패스
        </button>
      </div>
    </Frame>
  );
}
