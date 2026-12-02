/**
 * 일정 엔진: 날짜·시간대·동선 정리, 빈 곳 찾기, 이동 시간, 경비 추정.
 * 순수 계산 + Trip 객체를 직접 고치는 함수(put·organize 등)로 이뤄진다.
 * 상태 저장소(immer) 안에서 호출하므로 Trip을 바로 고쳐도 된다.
 */
import {
  AP, APC, B, BASEP, BI, BLOCKS, CITY_AP, CITY_C, CUR, DOW, FLIGHTS, FX, LINKS, LOCAL_GEO, PACK0, PL, PM, PRICE, SIMS, SYM,
} from "./data";
import type {
  BlockKey, Clock, Cur, DayInfo, Expense, Fixed, Flight, Gap, Item, Lodging, Me, Mode, MyPlace, Node, PackItem, Place, Trip,
} from "./types";

/* ---------- 지금 시각 ---------- */
let clock: Clock = SIMS.pre;
export function setClock(sim: string) {
  if (sim === "real") {
    const d = new Date();
    clock = { date: iso(d), h: d.getHours(), m: d.getMinutes() };
  } else clock = SIMS[sim] || SIMS.pre;
}
export const NOW = () => clock;

/* ---------- 한국어 조사 ---------- */
export function bat(w: string) {
  const c = String(w).trim().slice(-1),
    k = c.charCodeAt(0);
  if (k >= 0xac00 && k <= 0xd7a3) {
    const j = (k - 0xac00) % 28;
    return j === 0 ? 0 : j === 8 ? 2 : 1;
  }
  if ("013678".includes(c)) return "178".includes(c) ? 2 : 1;
  return 0;
}
/** 받침에 따라 a(받침 있음) / b(없음) */
export const J = (w: string, a: string, b: string) => w + (bat(w) ? a : b);
export const RO = (w: string) => w + (bat(w) === 1 ? "으로" : "로");

/* ---------- 날짜 ---------- */
export const pd = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const iso = (dt: Date) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
export const md = (s: string) => `${s.slice(5, 7)}/${s.slice(8, 10)}`;
export const range = (t: Trip) => `${md(t.start)}–${t.start.slice(5, 7) === t.end.slice(5, 7) ? t.end.slice(8, 10) : md(t.end)}`;
export function days(t: Trip): DayInfo[] {
  const o: DayInfo[] = [];
  let c = pd(t.start);
  const e = pd(t.end);
  let i = 1;
  while (c <= e) {
    o.push({ d: i++, iso: iso(c), date: `${c.getMonth() + 1}/${c.getDate()}`, dow: DOW[c.getDay()] });
    c = new Date(c.getFullYear(), c.getMonth(), c.getDate() + 1);
  }
  return o;
}
export type TripStatus = "up" | "on" | "ended";
export function status(t: Trip): TripStatus {
  const n = NOW().date;
  return n < t.start ? "up" : n > t.end ? "ended" : "on";
}
export function todayIdx(t: Trip): number | null {
  if (status(t) !== "on") return null;
  return days(t).findIndex((x) => x.iso === NOW().date) + 1;
}
export function nowBI() {
  const h = NOW().h;
  if (h < 9) return -1;
  const i = BLOCKS.findIndex((b) => h >= b.s && h < b.e);
  return i < 0 ? 5 : i;
}
export const dday = (t: Trip) => Math.round((pd(t.start).getTime() - pd(NOW().date).getTime()) / 86400000);
export const hm = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};
export const hhmm = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${min < 0 ? "전날 " : ""}${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
export const clockText = () => `${String(NOW().h).padStart(2, "0")}:${String(NOW().m).padStart(2, "0")}`;
export function tripSub(t: Trip) {
  const st = status(t);
  return st === "on" ? `여행 중 · ${todayIdx(t)}일차` : st === "up" ? `${range(t)} · D-${dday(t)}` : `${range(t)} · 지난 여행`;
}

/* ---------- 좌표 · 거리 · 이동 ---------- */
type LL = { lat: number; lng: number };
export const P = (it: Item): Place => PM[it.pid];
export function km(a: LL, b: LL) {
  const R = 6371,
    r = Math.PI / 180,
    dl = (b.lat - a.lat) * r,
    dn = (b.lng - a.lng) * r;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export function travel(a: LL, b: LL) {
  const d = km(a, b);
  let mode: string, min: number;
  if (d < 1.2) {
    mode = "도보";
    min = Math.max(5, Math.round(((d * 1.3) / 4.5) * 60));
  } else if (d < 15) {
    mode = "지하철";
    min = Math.round(10 + ((d * 1.3) / 30) * 60);
  } else if (d < 120) {
    mode = "전철";
    min = Math.round(15 + ((d * 1.25) / 60) * 60);
  } else {
    mode = "장거리 이동";
    min = Math.round(30 + ((d * 1.25) / 80) * 60);
  }
  return { mode, min, km: d };
}
export const kmTxt = (d: number) => (d < 1 ? `${Math.round(d * 1000)}m` : `${d < 10 ? d.toFixed(1) : Math.round(d)}km`);
export function routeMin(pl: LL, ap: string, mode: Mode) {
  const a = { lat: pl.lat, lng: pl.lng },
    b = { lat: APC[ap][0], lng: APC[ap][1] },
    d = km(a, b) * 1.3;
  return Math.round({ car: 5 + (d / 60) * 60, bus: 20 + (d / 50) * 60, subway: 10 + (d / 40) * 60 }[mode]);
}
export const geocode = (addr: string, table: [string, number, number][]) => {
  const a = String(addr).replace(/\s/g, "");
  const g = table.find(([k]) => a.includes(k));
  return g ? { key: g[0], lat: g[1], lng: g[2] } : null;
};
export function coordOf(x: Node): LL & { area: string } {
  if ("fx" in x) return { lat: APC[x.fx.ap][0], lng: APC[x.fx.ap][1], area: AP[x.fx.ap] };
  if ("lodg" in x) return { lat: x.lodg.lat, lng: x.lodg.lng, area: x.lodg.area };
  const p = P(x.it);
  return { lat: p.lat, lng: p.lng, area: p.area };
}
export function transfer(a: Node, b: Node) {
  const A = coordOf(a),
    C = coordOf(b),
    r = travel(A, C);
  return `${r.mode} ${r.min}분 · ${kmTxt(r.km)} · ${A.area} → ${C.area}`;
}

/* ---------- 고정 일정 (항공) ---------- */
export function blockAt(min: number) {
  const h = Math.floor(min / 60);
  if (h < 9) return -1;
  const i = BLOCKS.findIndex((b) => h >= b.s && h < b.e);
  return i < 0 ? 5 : i;
}
export function fixedList(t: Trip): Fixed[] {
  const out: Fixed[] = [];
  const n = days(t).length;
  if (t.out) {
    const f = t.out,
      bi = blockAt(hm(f.arr));
    BLOCKS.forEach((b, i) => {
      if (i < bi) out.push({ d: 1, b: b.k, off: true });
      else if (i === bi) out.push({ d: 1, b: b.k, name: "공항 도착 · 숙소로 이동", sub: `${f.no} ${f.arr} ${AP[f.to]} 도착`, ap: f.to });
    });
  }
  if (t.ret) {
    const f = t.ret,
      lv = hm(f.dep) - 130,
      bi = blockAt(lv);
    BLOCKS.forEach((b, i) => {
      if (i > bi) out.push({ d: n, b: b.k, off: true });
      else if (i === bi) out.push({ d: n, b: b.k, name: "공항으로 이동", sub: `${hhmm(lv)} 출발 · ${f.no} ${f.dep} 비행기`, ap: f.from });
    });
  }
  return out;
}
export const fx = (t: Trip, d: number, b: BlockKey) => fixedList(t).find((f) => f.d === d && f.b === b);
export const fixedAt = (t: Trip, d: number, b: BlockKey) => {
  const f = fx(t, d, b);
  return f && !f.off ? (f as Required<Pick<Fixed, "name" | "sub" | "ap">> & Fixed) : null;
};
export const offAt = (t: Trip, d: number, b: BlockKey) => {
  const f = fx(t, d, b);
  return !!(f && f.off);
};
export const blocked = (t: Trip, d: number, b: BlockKey) => !!fx(t, d, b);

/* ---------- 숙소 (박 단위) ---------- */
export const nightsN = (t: Trip) => Math.max(0, days(t).length - 1);
export const startLodg = (t: Trip, d: number) => (d > 1 ? t.lodg[d - 2] || null : null);
export const endLodg = (t: Trip, d: number) => (d < days(t).length ? t.lodg[d - 1] || null : null);
export const lodgName = (l: Lodging | null) => (l ? l.name || `${l.area} 근처 · 숙소 미정` : "숙소 미정");
export const lodgSub = (l: Lodging | null) => (l ? l.addr || `${l.area} 근처` : "");
export function setLodg(t: Trip, k: number, l: Lodging | null) {
  t.lodg[k - 1] = l;
  for (let j = k + 1; j <= nightsN(t); j++) {
    if (t.lsame[j]) t.lodg[j - 1] = l;
    else break;
  }
}
export const mainsOf = (t: Trip, d: number) =>
  t.items.filter((i) => i.main && i.status === "plan" && i.day === d).sort((a, b) => BI[a.block!] - BI[b.block!]);
export function stays(t: Trip) {
  const n = nightsN(t),
    o: { k: number; to: number; l: Lodging | null }[] = [];
  for (let k = 1; k <= n; k++) {
    const l = t.lodg[k - 1],
      p = o[o.length - 1];
    if (p && l && p.l && p.l.name === l.name && p.l.addr === l.addr && p.l.area === l.area) p.to = k;
    else o.push({ k, to: k, l });
  }
  return o;
}
export function stayLine(t: Trip, st: { k: number; to: number }) {
  const ds = days(t);
  return `${st.k === st.to ? st.k + "박" : st.k + "–" + st.to + "박"} · ${ds[st.k - 1].date} 체크인 → ${ds[st.to].date} 체크아웃`;
}

/* ---------- 배치 ---------- */
export function inBlock(t: Trip, d: number, b: BlockKey) {
  const l = t.items.filter((i) => i.status === "plan" && i.day === d && i.block === b);
  const tm = l.filter((i) => i.time).sort((a, c) => a.time!.localeCompare(c.time!));
  return [...tm, ...l.filter((i) => !i.time)];
}
export const load = (t: Trip, d: number, b: BlockKey, ex?: Item) =>
  inBlock(t, d, b)
    .filter((i) => i !== ex)
    .reduce((s, i) => s + P(i).dur, 0);
const dayLoad = (t: Trip, d: number) => t.items.filter((i) => i.status === "plan" && i.day === d).length;
function canFit(t: Trip, it: Item, d: number, b: BlockKey) {
  if (blocked(t, d, b)) return false;
  const p = P(it);
  if (load(t, d, b, it) + p.dur > B(b).cap) return false;
  if (B(b).meal && p.cat === "meal" && inBlock(t, d, b).some((i) => i !== it && P(i).cat === "meal")) return false;
  return true;
}
/** 목록에서 빼서 맨 뒤로 */
export function moveToEnd(t: Trip, it: Item) {
  t.items.splice(t.items.indexOf(it), 1);
  t.items.push(it);
}
export function put(t: Trip, it: Item, d: number, b: BlockKey) {
  it.day = d;
  it.block = b;
  it.status = "plan";
  if (it.time) {
    const h = +it.time.slice(0, 2);
    if (h < B(b).s || h >= B(b).e) {
      it.time = null;
      it.tend = null;
    }
  }
  moveToEnd(t, it);
}
function blockAnchor(t: Trip, d: number, bi: number): Node | null {
  const an: { pos: number; x: Node; main?: number }[] = [];
  const sl = startLodg(t, d);
  if (sl) an.push({ pos: -1, x: { lodg: sl } });
  if (d === 1 && t.out) an.push({ pos: blockAt(hm(t.out.arr)), x: { fx: { ap: t.out.to } } });
  mainsOf(t, d).forEach((m) => an.push({ pos: BI[m.block!], x: { it: m }, main: 1 }));
  const el = endLodg(t, d);
  if (el) an.push({ pos: 5, x: { lodg: el } });
  if (!an.length) return null;
  an.sort((a, b) => Math.abs(a.pos - bi) - Math.abs(b.pos - bi) || (b.main || 0) - (a.main || 0));
  return an[0].x;
}
export function autoPlace(t: Trip, it: Item, ds: number[]) {
  let best: { d: number; b: BlockKey; sc: number } | null = null;
  for (const d of ds)
    BLOCKS.forEach((bl, bi) => {
      if (!canFit(t, it, d, bl.k)) return;
      const a = blockAnchor(t, d, bi);
      const tm = a ? travel(coordOf({ it }), coordOf(a)).min : 0;
      const pi = P(it).pref.indexOf(bl.k);
      const sc = tm + (pi < 0 ? 45 : pi * 5) + dayLoad(t, d) * 2;
      if (!best || sc < best.sc) best = { d, b: bl.k, sc };
    });
  if (best) {
    const b = best as { d: number; b: BlockKey };
    put(t, it, b.d, b.b);
    return true;
  }
  return false;
}
const unplan = (i: Item) => {
  i.status = "saved";
  i.day = null;
  i.block = null;
  i.time = null;
  i.tend = null;
};
/** J처럼 정리하기: 메인·못 간 곳을 뺀 전부를 다시 배치 */
export function organize(t: Trip) {
  t.items.forEach((i) => {
    if (i.status !== "pass" && !i.main) unplan(i);
  });
  const all = days(t).map((x) => x.d);
  const cc = CITY_C[t.city] ? { lat: CITY_C[t.city][0], lng: CITY_C[t.city][1] } : null;
  const far = (it: Item) => (cc && km(cc, P(it)) > 20 ? 1 : 0);
  t.items
    .filter((i) => i.status === "saved")
    .map((it, idx) => ({ it, idx }))
    .sort((a, b) => far(b.it) - far(a.it) || P(a.it).pref.length - P(b.it).pref.length || a.idx - b.idx)
    .forEach(({ it }) => autoPlace(t, it, all));
  t.organized = true;
  t.dismissed = [];
}
export function nextBlock(t: Trip, d: number, b: BlockKey): BlockKey | null {
  for (let i = BI[b] + 1; i < BLOCKS.length; i++) if (!blocked(t, d, BLOCKS[i].k)) return BLOCKS[i].k;
  return null;
}
export type SeqEntry = { b: BlockKey; it?: Item; fx?: Fixed & { name: string; sub: string; ap: string } };
export function seq(t: Trip, d: number): SeqEntry[] {
  const o: SeqEntry[] = [];
  BLOCKS.forEach((bl) => {
    const f = fixedAt(t, d, bl.k);
    if (f) o.push({ fx: f, b: bl.k });
    else if (!offAt(t, d, bl.k)) inBlock(t, d, bl.k).forEach((i) => o.push({ it: i, b: bl.k }));
  });
  return o;
}
export const seqNode = (s: SeqEntry): Node => (s.fx ? { fx: s.fx } : { it: s.it! });

/** 비행 시간과 겹친 장소를 담기로 돌려보낸다 */
export function reconcile(t: Trip) {
  let n = 0;
  t.items.forEach((i) => {
    if (i.status === "plan" && blocked(t, i.day!, i.block!)) {
      unplan(i);
      i.main = false;
      n++;
    }
  });
  return n;
}

/* ---------- 빈 곳 (확인할 것) ---------- */
export function gaps(t: Trip | null): Gap[] {
  const g: Gap[] = [];
  if (!t) return g;
  for (let k = 1; k <= nightsN(t); k++)
    if (!t.lodg[k - 1]) g.push({ id: "lodg-" + k, k, t: `${k}박 숙소가 없어요`, s: `${days(t)[k - 1].date} 밤`, a: "숙소 정하기" });
  days(t).forEach(({ d, date }) => {
    if (!mainsOf(t, d).length)
      g.push({ id: "main-" + d, d, t: `${d}일차 메인 여행지가 없어요`, s: `${date} · 메인을 정하면 그 근처로 일정을 짜요`, a: "메인 정하기", x: "자유롭게" });
  });
  if (t.organized)
    days(t).forEach(({ d }) =>
      BLOCKS.forEach((bl) => {
        if (blocked(t, d, bl.k)) return;
        const l = inBlock(t, d, bl.k);
        if (bl.meal && !l.some((i) => P(i).cat === "meal"))
          g.push({ id: d + "-" + bl.k, t: `${d}일차 ${bl.n}에 먹을 곳이 없어요`, s: l.length ? `${bl.n}엔 ${P(l[0]).name}만 있어요` : `${bl.n} ${bl.r}`, a: "식당 담기", x: "알아서 먹을게요" });
        else if (!l.length && !bl.meal) g.push({ id: d + "-" + bl.k, t: `${d}일차 ${J(bl.n, "이", "가")} 비어 있어요`, s: `${bl.n} ${bl.r}`, a: "채우기", x: "비워두기" });
      }),
    );
  return g.filter((x) => !t.dismissed.includes(x.id));
}

/* ---------- 숙소 지역 추천 ---------- */
export function recommendArea(t: Trip) {
  const src = t.items.filter((i) => i.main && i.status === "plan");
  const base = src.length ? src : t.items.filter((i) => i.status !== "pass");
  if (!base.length) return null;
  const c = { lat: base.reduce((s, i) => s + P(i).lat, 0) / base.length, lng: base.reduce((s, i) => s + P(i).lng, 0) / base.length };
  let best: { key: string; lat: number; lng: number; d: number } | null = null;
  LOCAL_GEO.forEach(([k, lat, lng]) => {
    const d = km(c, { lat, lng });
    if (!best || d < best.d) best = { key: k, lat, lng, d };
  });
  const bb = best as unknown as { key: string; lat: number; lng: number };
  const mins = base.map((i) => travel({ lat: bb.lat, lng: bb.lng }, P(i)).min);
  return {
    area: bb.key,
    lat: bb.lat,
    lng: bb.lng,
    avg: Math.round(mins.reduce((x, y) => x + y, 0) / mins.length),
    max: Math.max(...mins),
    by: src.length ? "메인 여행지" : "담은 곳",
    n: base.length,
  };
}

/* ---------- 가는 길 ---------- */
export function originOf(t: Trip, places: MyPlace[]): MyPlace | null {
  if (t.originCustom) return t.originCustom;
  return places.find((p) => p.id === t.origin) || places.find((p) => p.def) || null;
}
export function outbound(t: Trip, places: MyPlace[]) {
  if (!t.out) return null;
  const o = originOf(t, places);
  if (!o) return { o: null as null };
  const m = routeMin(o, t.out.from, t.mode),
    ap = hm(t.out.dep) - 120,
    lv = ap - m;
  return { o, m, ap, lv };
}
export function findFlight(raw: string, dir: "out" | "ret", city: string): { err: string } | { f: Flight } {
  const no = String(raw).replace(/\s/g, "").toUpperCase();
  if (!no) return { err: "편명을 넣어 주세요." };
  const f = FLIGHTS[no];
  if (!f) return { err: `'${no}' 편을 찾지 못했어요. 편명을 다시 확인해 주세요.` };
  const ap = CITY_AP[city];
  if (dir === "out" && f.to !== ap) return { err: `${J(no, "은", "는")} ${AP[ap]}행이 아니에요.` };
  if (dir === "ret" && f.from !== ap) return { err: `${J(no, "은", "는")} ${AP[ap]} 출발이 아니에요.` };
  return { f: { ...f, no } };
}

/* ---------- 장소 인식 (담기) ---------- */
export function findPlaces(q: string, city: string) {
  const n = q.replace(/\s/g, "");
  const c = CITY_C[city] || [0, 0],
    o = { lat: c[0], lng: c[1] };
  return PL.filter((p) => km(o, p) < 250 && (p.kw.some((k) => n.includes(k)) || p.name.replace(/\s/g, "").includes(n))).sort(
    (a, b) => km(o, a) - km(o, b),
  );
}
export function linkPlaces(q: string, city: string) {
  const k = Object.keys(LINKS).find((k) =>
    q
      .toLowerCase()
      .replace(/^https?:\/\/(www\.)?/, "")
      .startsWith(k),
  );
  const c = CITY_C[city];
  return k ? LINKS[k].map((id) => PM[id]).filter((p) => km({ lat: c[0], lng: c[1] }, p) < 250) : [];
}

/* ---------- 경비 (혼자 관리 · 환율·가격은 시연용 고정값) ---------- */
export const curOf = (t: Trip): Cur => CUR[t.city] || "KRW";
export const toKRW = (a: number, c: Cur) => Math.round(a * FX[c]);
export const fmt = (a: number, c: Cur) => SYM[c] + Math.round(a).toLocaleString("ko-KR");
export const won = (a: number) => "₩" + Math.round(a).toLocaleString("ko-KR");
export const priceOf = (t: Trip, p: Place) => (p.id in PRICE ? PRICE[p.id] : (BASEP[curOf(t)] || BASEP.JPY)[p.cat]);
function transCost(t: Trip, a: Node, b: Node) {
  const r = travel(coordOf(a), coordOf(b));
  if (r.mode === "도보") return 0;
  if (curOf(t) === "VND") return r.mode === "지하철" ? 40000 : Math.round(r.km * 8000);
  return r.mode === "지하철" ? 250 : Math.round(r.km * 25);
}
export function estimate(t: Trip) {
  let places = 0,
    trans = 0,
    n = 0;
  days(t).forEach(({ d }) => {
    const sl = startLodg(t, d);
    let prev: Node | null = sl ? { lodg: sl } : null;
    seq(t, d).forEach((s) => {
      const x = seqNode(s);
      if (prev) trans += transCost(t, prev, x);
      if (s.it) {
        places += priceOf(t, P(s.it));
        n++;
      }
      prev = x;
    });
    const el = endLodg(t, d);
    if (el && prev) trans += transCost(t, prev, { lodg: el });
  });
  return { c: curOf(t), places, trans, n, local: places + trans };
}
const sumKRW = (l: Expense[]) => l.reduce((s, e) => s + toKRW(e.amt, e.cur), 0);
export const preSum = (t: Trip) => sumKRW(t.exp.filter((e) => e.pre));
export const spentSum = (t: Trip) => sumKRW(t.exp);
export const dayExp = (t: Trip, d: number) => t.exp.filter((e) => !e.pre && e.day === d);
export const placeExp = (t: Trip, pid: string) => t.exp.filter((e) => e.pid === pid);
export { sumKRW };
export function budgetOf(t: Trip) {
  if (t.budget) return { v: t.budget, auto: false };
  const es = estimate(t);
  return { v: Math.ceil((preSum(t) + toKRW(es.local, es.c)) / 10000) * 10000, auto: true };
}

/* ---------- 준비물 · 추억 · 내 정보 ---------- */
export const pack0 = (done: number[] = []): PackItem[] => PACK0.map((n, i) => ({ id: i + 1, n, done: done.includes(i) }));
export const dayOpen = (t: Trip, d: number) => {
  const st = status(t);
  return st === "ended" || (st === "on" && d <= (todayIdx(t) || 0));
};
export const memOf = (t: Trip, k: "p" | "d", id: number) => (t.mem && t.mem[k] && t.mem[k][id]) || null;
export const memPlaces = (t: Trip, d: number) => seq(t, d).filter((x) => x.it).map((x) => x.it!);
export function memCount(t: Trip) {
  const all = [...Object.values(t.mem?.p || {}), ...Object.values(t.mem?.d || {})];
  return { ph: all.reduce((s, m) => s + m.ph.length, 0), memo: all.filter((m) => m.memo).length };
}
export function passOk(t: Trip, me: Me) {
  if (!me.passport) return true;
  const e = pd(t.end);
  const lim = new Date(e.getFullYear(), e.getMonth() + 6, e.getDate());
  return pd(me.passport) >= lim;
}
