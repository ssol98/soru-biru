"use client";
import { GRouteMap, hasMaps } from "../GMap";
import { useEffect, useRef } from "react";
import { AP, B, BI, BLOCKS, CAT, MODEN } from "@/lib/domain/data";
import {
  clockText, coordOf, dayExp, days, endLodg, fixedAt, hhmm, inBlock, lodgName, mainsOf, nextBlock, nowBI, offAt, outbound, P, RO,
  seq, seqNode, startLodg, sumKRW, todayIdx, transfer, travel, won, type SeqEntry,
} from "@/lib/domain/engine";
import type { Node, Trip } from "@/lib/domain/types";
import { curTrip, useApp } from "@/lib/store";
import { Ic } from "../icons";
import { Frame, Ttl, TripHead, pressable } from "../ui";
import { CreateForm } from "./Create";

const capH = (dur: number) => Math.max(40, Math.min(112, Math.round(dur * 0.45)));
let dragU: number | null = null;

export function PlanScreen() {
  const t = useApp(curTrip);
  const hadTrips = useApp((s) => s.trips.length > 0);
  if (!t)
    return (
      <Frame head={<Ttl title="일정" sub={hadTrips ? "다가오는 여행이 없어요" : "첫 여행을 만들어 보세요"} />}>
        <h2 className="h2">어디로 가요?</h2>
        <p className="sub">도시와 날짜부터 정해요. {hadTrips ? "다녀온 여행은 [마이] › 내 여행 기록에 있어요." : ""}</p>
        <CreateForm />
      </Frame>
    );
  return <TripPlan t={t} />;
}

function TripPlan({ t }: { t: Trip }) {
  const view = useApp((s) => s.view);
  const cardIdx = useApp((s) => s.cardIdx);
  const { setView, setCardIdx, organize, openCollect } = useApp.getState();
  const ds = days(t),
    td = todayIdx(t);
  const left = t.items.filter((i) => i.status === "saved").length;
  const pages = useRef<HTMLDivElement>(null);
  const fromScroll = useRef(false);

  // 일차 칩·처음 진입 → 해당 페이지로
  useEffect(() => {
    const pg = pages.current;
    if (!pg) return;
    if (fromScroll.current) {
      fromScroll.current = false;
      return;
    }
    pg.scrollTo({ left: cardIdx * pg.clientWidth, behavior: "smooth" });
  }, [cardIdx]);
  useEffect(() => {
    const pg = pages.current;
    if (pg) pg.scrollLeft = useApp.getState().cardIdx * pg.clientWidth;
  }, [t.id]);

  const onScroll = () => {
    const pg = pages.current!;
    const i = Math.max(0, Math.min(Math.round(pg.scrollLeft / pg.clientWidth), ds.length - 1));
    if (i !== useApp.getState().cardIdx) {
      fromScroll.current = true;
      setCardIdx(i);
    }
  };
  // 마우스로 빈 곳을 끌어 일차 넘기기 (데스크톱)
  const onMouseDown = (e: React.MouseEvent) => {
    const pg = pages.current!;
    if (e.button !== 0 || (e.target as HTMLElement).closest('[draggable="true"],button,input,select,a')) return;
    const sx = e.pageX,
      sl = pg.scrollLeft;
    pg.classList.add("dragging");
    const mv = (ev: MouseEvent) => (pg.scrollLeft = sl - (ev.pageX - sx));
    const up = () => {
      window.removeEventListener("mousemove", mv);
      pg.classList.remove("dragging");
      const i = Math.max(0, Math.min(Math.round(pg.scrollLeft / pg.clientWidth), ds.length - 1));
      pg.scrollTo({ left: i * pg.clientWidth, behavior: "smooth" });
      setCardIdx(i);
    };
    window.addEventListener("mousemove", mv);
    window.addEventListener("mouseup", up, { once: true });
  };

  return (
    <Frame head={<TripHead t={t} />}>
      <div className="daybar">
        <div className="chipsx" role="tablist" aria-label="일차">
          {ds.map((x, i) => (
            <button
              key={x.d}
              role="tab"
              className={`${x.d === td ? "td" : ""} ${td && x.d < td ? "pst" : ""}`}
              aria-current={i === cardIdx}
              aria-label={`${x.d}일차 ${x.date}${x.d === td ? " 오늘" : ""}`}
              onClick={() => setCardIdx(i)}
            >
              <b>{+x.iso.slice(8)}</b>
              <small>{x.dow}</small>
            </button>
          ))}
        </div>
        <div className="vtoggle" role="radiogroup" aria-label="보기 방식">
          <button role="radio" aria-checked={view === "detail"} onClick={() => setView("detail")}>
            상세
          </button>
          <button role="radio" aria-checked={view === "order"} onClick={() => setView("order")}>
            순서
          </button>
        </div>
      </div>
      {!t.organized ? (
        <div className="card notice" style={{ margin: "0 0 12px" }}>
          <span>
            담은 곳 <b>{left}곳</b>을 메인 여행지 주변으로 정리할까요?
          </span>
          {left ? (
            <button className="mini" onClick={() => organize()}>
              J처럼 정리하기
            </button>
          ) : (
            <button className="mini" onClick={openCollect}>
              담기로 가기
            </button>
          )}
        </div>
      ) : left ? (
        <div className="card notice" style={{ margin: "0 0 12px" }}>
          <span>
            아직 일정에 없는 곳 <b>{left}곳</b>
          </span>
          <button className="mini" onClick={openCollect}>
            담기에서 넣기
          </button>
        </div>
      ) : null}
      <div className="pages" ref={pages} onScroll={onScroll} onMouseDown={onMouseDown}>
        {ds.map((x) => (
          <div className="page" key={x.d}>
            <DayPage t={t} d={x.d} />
            <p className="swipehint">
              {x.d > 1 ? "‹ " + (x.d - 1) + "일차" : ""}
              {x.d > 1 && x.d < ds.length ? "  ·  " : ""}
              {x.d < ds.length ? x.d + 1 + "일차 ›" : ""} 좌우로 밀어서 이동
            </p>
          </div>
        ))}
      </div>
    </Frame>
  );
}

function MainRow({ t, d }: { t: Trip; d: number }) {
  const push = useApp((s) => s.push);
  const ms = mainsOf(t, d);
  return (
    <div className="card mainrow" {...pressable(() => push({ v: "main", d }))}>
      <span className="star">★</span>
      <div className="nm">
        {ms.length ? (
          ms.map((m) => (
            <span key={m.uid} style={{ display: "contents" }}>
              <b>{P(m).name}</b>
              <small>
                {B(m.block!).n}
                {m.time ? ` · ${m.time}${m.tend ? "–" + m.tend : ""}` : ""}
              </small>
            </span>
          ))
        ) : (
          <>
            <b>메인 여행지 정하기</b>
            <small>그날 꼭 갈 곳을 정하면 그 근처로 일정을 짜요</small>
          </>
        )}
      </div>
      <span className="chev">›</span>
    </div>
  );
}

const MvRow = ({ a, c }: { a: Node; c: Node }) => (
  <div className="tr tmv">
    <div className="tt" />
    <div className="tc" />
    <div className="tx">
      <span className="mvchip">{transfer(a, c)}</span>
    </div>
  </div>
);

function FixRow({ icon, title, sub, onTap, tm, past }: { icon: string; title: string; sub: string; onTap?: () => void; tm?: string; past?: boolean }) {
  return (
    <div className={`tr ${onTap ? "tap" : ""} ${past ? "past" : ""}`} {...(onTap ? pressable(onTap) : {})}>
      <div className="tt">{tm || ""}</div>
      <div className="tc">
        <span className="cap ghost">
          <Ic k={icon} />
        </span>
      </div>
      <div className="tx">
        <div className="tn">{title}</div>
        <div className="ts">{sub}</div>
      </div>
      {onTap && <span className="chev">›</span>}
    </div>
  );
}

function DayPage({ t, d }: { t: Trip; d: number }) {
  const view = useApp((s) => s.view);
  const places = useApp((s) => s.places);
  const A = useApp.getState();
  const ds = days(t),
    td = todayIdx(t),
    isT = d === td,
    nb = isT ? nowBI() : -9;
  const sq = seq(t, d);
  const de = dayExp(t, d);

  const head = (
    <>
      <MainRow t={t} d={d} />
      <div className="exrow">
        <span {...pressable(A.openMoney)}>
          이날 쓴 돈 <b>{won(sumKRW(de))}</b>
          {de.length ? ` · ${de.length}건` : ""} ›
        </span>
        <button className="mini" onClick={() => A.exNew(String(d))}>
          + 지출
        </button>
      </div>
    </>
  );

  if (view === "order")
    return (
      <>
        {head}
        <div className="olist">
          {sq.length ? (
            sq.map((s, i) =>
              s.fx ? (
                <div className="oi fx" key={"f" + i}>
                  <span className="n" style={{ background: "var(--muted)" }}>
                    {i + 1}
                  </span>
                  {s.fx.name}
                </div>
              ) : (
                <button key={s.it!.uid} className="oi" onClick={() => A.push(s.it!.main ? { v: "main", d } : { v: "place", u: s.it!.uid })}>
                  <span className="n" style={{ background: B(s.b).c }}>
                    {i + 1}
                  </span>
                  {s.it!.main ? "★ " : ""}
                  {P(s.it!).name}
                </button>
              ),
            )
          ) : (
            <div className="empty">이날은 아직 일정이 없어요.</div>
          )}
        </div>
      </>
    );

  const nx = isT ? sq.findIndex((s) => BI[s.b] > nb) : -1;
  const rows: React.ReactNode[] = [];
  let prev: Node | null = null;

  if (d === 1) {
    const ob = outbound(t, places);
    const ok = ob && "m" in ob && ob.o;
    rows.push(
      <div className="tbh" key="go-h">
        <span className="tpl" style={{ ["--bc" as string]: "var(--muted)" }}>
          가는 길{t.out && <i> {t.out.no}</i>}
        </span>
      </div>,
      <FixRow
        key="go"
        icon="home"
        title={ok ? `${ob.o!.name}에서 출발` : t.out ? "출발지를 골라 주세요" : "항공편을 넣어 주세요"}
        sub={
          ok
            ? `${MODEN[t.mode]} ${ob.m}분 → ${AP[t.out!.from]} ${t.out!.ft || ""} ${hhmm(ob.ap!)} 도착 → ${t.out!.dep} 출발 → ${t.out!.arr} ${AP[t.out!.to]}`
            : "편명을 넣으면 공항까지 걸리는 시간으로 나갈 시각을 거꾸로 계산해요"
        }
        onTap={() => A.push({ v: "out" })}
        tm={ok ? hhmm(ob.lv!) : ""}
        past={isT}
      />,
    );
  } else {
    const l = startLodg(t, d);
    rows.push(
      <FixRow
        key="start"
        icon="bed"
        title={lodgName(l)}
        sub={l ? `${l.area} · ${d - 1}박 숙소에서 시작` : "숙소를 정하면 여기서 하루가 시작돼요"}
        onTap={l ? undefined : () => A.push({ v: "lodging" })}
        past={isT && nb >= 0}
      />,
    );
    if (l) prev = { lodg: l };
  }

  BLOCKS.forEach((bl, bi) => {
    if (offAt(t, d, bl.k)) return;
    const f = fixedAt(t, d, bl.k),
      l = f ? [] : inBlock(t, d, bl.k),
      ld = l.reduce((s, i) => s + P(i).dur, 0);
    const st = isT ? (bi < nb ? "past" : bi === nb ? "now" : "") : "";
    const inner: React.ReactNode[] = [];
    if (st === "now")
      inner.push(
        <div className="nowl" key="now">
          <span>{clockText()}</span>
        </div>,
      );
    if (f) {
      if (prev) inner.push(<MvRow key="mvf" a={prev} c={{ fx: f }} />);
      inner.push(
        <div className="tr" key="fx">
          <div className="tt" />
          <div className="tc">
            <span className="cap ghost">
              <Ic k="plane" />
            </span>
          </div>
          <div className="tx">
            <div className="tn">
              {sq.findIndex((s) => s.fx && s.b === bl.k) === nx && <em className="nx">다음</em>}
              {f.name}
            </div>
            <div className="ts">{f.sub}</div>
          </div>
        </div>,
      );
      prev = { fx: f };
    } else {
      if (!l.length) inner.push(<div className="tempty" key="empty">{st === "past" ? "지나간 시간" : "비어 있어요 · 여기로 끌어다 놓을 수 있어요"}</div>);
      l.forEach((it) => {
        const p = P(it),
          x2: Node = { it },
          idx = sq.findIndex((s: SeqEntry) => s.it === it);
        if (prev) inner.push(<MvRow key={"mv" + it.uid} a={prev} c={x2} />);
        const nbk = nextBlock(t, d, it.block!),
          later = ds.some((y) => y.d > d);
        const open = () => A.push(it.main ? { v: "main", d } : { v: "place", u: it.uid });
        inner.push(
          <div
            key={it.uid}
            className={`tr it tap ${it.main ? "is-main" : "is-got"}`}
            draggable={!it.main}
            data-u={it.uid}
            {...pressable(open)}
            onDragStart={(e) => {
              dragU = it.uid;
              e.currentTarget.classList.add("dragging");
              e.dataTransfer.setData("text/plain", String(it.uid));
            }}
            onDragEnd={(e) => e.currentTarget.classList.remove("dragging")}
          >
            <div className="tt">{it.time || ""}</div>
            <div className="tc">
              <span className={`cap ${it.main ? "main" : ""}`} style={{ ["--bc" as string]: bl.c, height: capH(p.dur) }}>
                <Ic k={p.cat} />
              </span>
            </div>
            <div className="tx">
              <div className="tn">
                {idx === nx && <em className="nx">다음</em>}
                {it.main && <span className="star">★</span>}
                {p.name}
              </div>
              <div className="ts">
                {it.time && it.tend ? `${it.time}–${it.tend} · ` : ""}
                {p.dur}분 · {p.city !== t.city ? p.city + " " : ""}
                {p.area} · {CAT[p.cat]}
              </div>
              {st === "now" && (
                <div className="qa" onClick={(e) => e.stopPropagation()}>
                  <button className="mini" disabled={!nbk} onClick={() => A.defer(it.uid)}>
                    {nbk ? RO(B(nbk).n) + " 미루기" : "미룰 시간대 없음"}
                  </button>
                  <button className="mini" disabled={!later} onClick={() => A.askDay(it.uid, "move")}>
                    다른 날로
                  </button>
                  <button className="mini" onClick={() => A.pass(it.uid)}>
                    이번엔 패스
                  </button>
                  <button className="mini" onClick={() => A.exNew(String(d), it.pid)}>
                    + 지출
                  </button>
                </div>
              )}
            </div>
            <span className="chev">›</span>
          </div>,
        );
        prev = x2;
      });
    }
    rows.push(
      <div className={`tb ${st}`} style={{ ["--bc" as string]: bl.c }} key={bl.k}>
        <div className="tbh">
          <span className="tpl">
            {bl.n} <i>{bl.r}</i>
          </span>
          {st === "now" && <span className="nowtag">지금</span>}
          {f ? null : ld > bl.cap ? <span className="full">빡빡해요 +{ld - bl.cap}분</span> : <span className="room">여유 {bl.cap - ld}분</span>}
        </div>
        <DropZone d={d} b={bl.k}>
          {inner}
        </DropZone>
      </div>,
    );
  });

  if (d < ds.length) {
    const l = endLodg(t, d);
    rows.push(
      <div className="tbh" key="end-h">
        <span className="tpl" style={{ ["--bc" as string]: "var(--muted)" }}>
          끝
        </span>
      </div>,
    );
    if (l && prev) rows.push(<MvRow key="mv-end" a={prev} c={{ lodg: l }} />);
    rows.push(
      <FixRow key="end" icon="bed" title={lodgName(l)} sub={l ? `${l.area} · ${d}박 숙소` : "숙소를 정해 주세요"} onTap={l ? undefined : () => A.push({ v: "lodging" })} />,
    );
  }

  return (
    <>
      {head}
      <RouteMap t={t} d={d} sq={sq} />
      {rows}
    </>
  );
}

function DropZone({ d, b, children }: { d: number; b: string; children: React.ReactNode }) {
  const drop = useApp((s) => s.dropItem);
  return (
    <div
      className="dz"
      onDragOver={(e) => {
        if (dragU == null) return;
        e.preventDefault();
        e.currentTarget.classList.add("over");
      }}
      onDragLeave={(e) => e.currentTarget.classList.remove("over")}
      onDrop={(e) => {
        e.preventDefault();
        e.currentTarget.classList.remove("over");
        if (dragU == null) return;
        const tg = (e.target as HTMLElement).closest("[data-u]") as HTMLElement | null;
        const u = dragU;
        dragU = null;
        drop(u, d, b as never, tg ? +tg.dataset.u! : null);
      }}
    >
      {children}
    </div>
  );
}

/** 일차별 동선 미니 지도: 먼 곳도 한 화면에 들도록 중심에서의 거리를 제곱근으로 줄여 그린다 */
function RouteMap({ t, d, sq }: { t: Trip; d: number; sq: SeqEntry[] }) {
  type Pt = { x: Node; k: "h" | "a" | "p"; c?: string };
  const pts: Pt[] = [];
  const sl = d > 1 ? startLodg(t, d) : null;
  if (sl) pts.push({ x: { lodg: sl }, k: "h" });
  sq.forEach((s) => pts.push(s.fx ? { x: seqNode(s), k: "a" } : { x: seqNode(s), k: "p", c: B(s.b).c }));
  const el = d < days(t).length ? endLodg(t, d) : null;
  if (el) pts.push({ x: { lodg: el }, k: "h" });
  const P2 = pts.map((p) => ({ ...p, g: coordOf(p.x) }));
  if (P2.filter((p) => p.k === "p").length < 1 || P2.length < 2) return null;

  const W = 320,
    H = 128,
    pad = 18;
  const cl = P2.reduce((a, p) => a + p.g.lat, 0) / P2.length,
    cn = P2.reduce((a, p) => a + p.g.lng, 0) / P2.length,
    kx = Math.cos((cl * Math.PI) / 180);
  const V = P2.map((p) => {
    const dx = (p.g.lng - cn) * kx * 111,
      dy = (p.g.lat - cl) * 111,
      r = Math.hypot(dx, dy);
    const f = r > 0 ? Math.sqrt(r) / r : 0;
    return [dx * f, dy * f];
  });
  const xs = V.map((v) => v[0]),
    ys = V.map((v) => v[1]);
  let x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  if (x1 - x0 < 0.5) {
    x0 -= 0.25;
    x1 += 0.25;
  }
  if (y1 - y0 < 0.5) {
    y0 -= 0.25;
    y1 += 0.25;
  }
  const sc = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0)),
    ox = (W - (x1 - x0) * sc) / 2,
    oy = (H - (y1 - y0) * sc) / 2;
  const XY = (i: number) => [ox + (V[i][0] - x0) * sc, H - (oy + (V[i][1] - y0) * sc)];

  let n = 0;
  const seen: Record<string, 1> = {};
  const marks = P2.map((p, i) => {
    const [x, y] = XY(i);
    if (p.k === "h") {
      const key = x.toFixed(0) + "_" + y.toFixed(0);
      if (seen[key]) return null;
      seen[key] = 1;
      return (
        <g key={i}>
          <rect className="rbase" x={x - 9} y={y - 9} width={18} height={18} rx={5} />
          <g transform={`translate(${x - 6} ${y - 6}) scale(.5)`} style={{ color: "var(--surface)" }}>
            <Ic k="bed" size={24} />
          </g>
        </g>
      );
    }
    if (p.k === "a")
      return (
        <g key={i}>
          <circle className="rbase" cx={x} cy={y} r={9} />
          <g transform={`translate(${x - 6} ${y - 6}) scale(.5)`} style={{ color: "var(--surface)" }}>
            <Ic k="plane" size={24} />
          </g>
        </g>
      );
    n++;
    return (
      <g key={i}>
        <circle cx={x} cy={y} r={9.5} style={{ fill: p.c }} />
        <text className="rt" x={x} y={y}>
          {n}
        </text>
      </g>
    );
  });
  const line = P2.map((_, i) => {
    const [x, y] = XY(i);
    return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }).join(" ");
  let tot = 0,
    cnt = 0,
    far: { min: number; mode: string; a: string; b: string } | null = null;
  for (let i = 1; i < P2.length; i++) {
    const r = travel(P2[i - 1].g, P2[i].g);
    if (r.mode === "도보" && r.min < 3) continue;
    tot += r.min;
    cnt++;
    if (!far || r.min > far.min) far = { min: r.min, mode: r.mode, a: P2[i - 1].g.area, b: P2[i].g.area };
  }
  const hm2 = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60 ? (m % 60) + "분" : ""}`.trim() : `${m}분`);
  const fr = far as { min: number; mode: string; a: string; b: string } | null;
  const svg = (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${d}일차 동선 지도`}>
      <rect className="rbg" x={0} y={0} width={W} height={H} rx={14} />
      <path className="rl" d={line} />
      {marks}
    </svg>
  );
  return (
    <div className="card rmap">
      <GRouteMap
        label={`${d}일차 동선 지도`}
        pins={P2.map((p, i) => ({
          lat: p.g.lat,
          lng: p.g.lng,
          base: p.k !== "p",
          color: p.c,
          label: p.k === "h" ? "숙" : p.k === "a" ? "✈" : String(P2.slice(0, i + 1).filter((x) => x.k === "p").length),
          title: p.g.area,
        }))}
        fallback={svg}
      />
      <div className="rfoot">
        <span>
          이동 <b>{cnt}번</b> · 약 <b>{hm2(tot)}</b>
        </span>
        {!hasMaps() && <span>먼 곳은 줄여서 그렸어요</span>}
        {fr && (
          <span>
            가장 긴 구간 {fr.a} → {fr.b} {fr.mode} {fr.min}분
          </span>
        )}
      </div>
    </div>
  );
}
