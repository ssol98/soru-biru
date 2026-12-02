/** 시연용 시작 데이터: 오사카 2박 3일(다가오는 여행) + 지난 여행 2개 */
import { FLIGHTS, GRADS, INITIAL } from "./data";
import { organize, pack0 } from "./engine";
import type { BlockKey, Cur, ExpCat, Expense, Item, ItemStatus, Me, MyPlace, Trip } from "./types";

export type UserMode = "org" | "raw" | "new";

export interface Seq {
  uid: number;
  exp: number;
}

export function mkItem(seq: Seq, pid: string, day: number | null = null, block: BlockKey | null = null, st: ItemStatus = "saved", extra: Partial<Item> = {}): Item {
  return { uid: ++seq.uid, pid, day, block, time: null, tend: null, status: st, main: false, ...extra };
}
export function mkExp(seq: Seq, amt: number, cur: Cur, cat: ExpCat, o: Partial<Expense> = {}): Expense {
  return { id: ++seq.exp, amt, cur, cat, pay: "card", day: null, pid: "", memo: "", pre: false, ...o };
}

function archives(seq: Seq): Trip[] {
  const ex = (a: number, c: Cur, k: ExpCat, o: Partial<Expense> = {}) => mkExp(seq, a, c, k, o);
  const hakata = { name: "하카타역 앞 호텔", addr: "후쿠오카 하카타역 앞", area: "하카타", lat: 33.5902, lng: 130.4207 };
  const f: Trip = {
    id: "fuk", city: "후쿠오카", start: "2026-08-14", end: "2026-08-16", out: null, ret: null, origin: null, mode: "bus",
    budget: null, lres: {}, pack: pack0(), mem: { p: {}, d: {} },
    exp: [
      ex(310000, "KRW", "항공", { pre: true, memo: "왕복 항공권" }),
      ex(184000, "KRW", "숙소", { pre: true, memo: "하카타역 앞 호텔 2박" }),
      ex(1980, "JPY", "식비", { day: 1, pid: "f2" }),
      ex(8600, "JPY", "쇼핑", { day: 1, pid: "f1" }),
      ex(4200, "JPY", "식비", { day: 1, pid: "f4" }),
      ex(1340, "JPY", "교통", { day: 2, memo: "다자이후 왕복", pay: "cash" }),
      ex(800, "JPY", "입장료", { day: 3, pid: "f7" }),
    ],
    lodg: [hakata, { ...hakata }], lsame: [], organized: true, dismissed: [], items: [],
  };
  (
    [["f3", 1, "am"], ["f2", 1, "lunch"], ["f1", 1, "pm"], ["f4", 1, "eve"], ["f6", 2, "am"], ["f8", 2, "lunch"], ["f7", 3, "am"]] as [string, number, BlockKey][]
  ).forEach(([p, d, b]) => f.items.push(mkItem(seq, p, d, b, "plan")));
  f.items.push(mkItem(seq, "f5", null, null, "pass"));
  const fu = (pid: string) => f.items.find((i) => i.pid === pid)!.uid;
  f.mem = {
    p: {
      [fu("f2")]: { ph: [{ g: GRADS[0] }, { g: GRADS[3] }], memo: "줄 서서 먹은 보람 있었음" },
      [fu("f6")]: { ph: [{ g: GRADS[2] }], memo: "아침 일찍 가서 한산했다" },
    },
    d: { 1: { ph: [], memo: "첫날부터 2만 보. 그래도 다 먹었다" } },
  };

  const resort = { name: "미케 비치 리조트", addr: "다낭 미케 비치로", area: "미케", lat: 16.06, lng: 108.247 };
  const n: Trip = {
    id: "dan", city: "다낭", start: "2026-05-01", end: "2026-05-04", out: null, ret: null, origin: null, mode: "bus",
    budget: null, lres: {}, pack: pack0(), mem: { p: {}, d: {} },
    exp: [
      ex(452000, "KRW", "항공", { pre: true, memo: "왕복 항공권" }),
      ex(390000, "KRW", "숙소", { pre: true, memo: "미케 비치 리조트 3박" }),
      ex(85000, "VND", "식비", { day: 1, pid: "n4", pay: "cash" }),
      ex(950000, "VND", "입장료", { day: 2, pid: "n2" }),
      ex(320000, "VND", "교통", { day: 2, memo: "그랩" }),
    ],
    lodg: [1, 2, 3].map(() => ({ ...resort })), lsame: [], organized: true, dismissed: [], items: [],
  };
  ([["n1", 1, "am"], ["n4", 1, "lunch"], ["n3", 1, "pm"], ["n2", 2, "am"], ["n5", 3, "night"]] as [string, number, BlockKey][]).forEach(([p, d, b]) =>
    n.items.push(mkItem(seq, p, d, b, "plan")),
  );
  n.items.push(mkItem(seq, "n6", null, null, "pass"));
  n.mem = { p: {}, d: { 2: { ph: [{ g: GRADS[1] }, { g: GRADS[4] }, { g: GRADS[2] }], memo: "바나힐 안개 때문에 아무것도 안 보였지만 웃겼음" } } };
  return [f, n];
}

function osaka(seq: Seq, org: boolean): Trip {
  const nbx = { name: "난바 크로스 호텔", addr: "오사카시 주오구 난바 3-1", area: "난바", lat: 34.6658, lng: 135.501 };
  const t: Trip = {
    id: "osaka", city: "오사카", start: "2026-11-20", end: "2026-11-22",
    out: { ...FLIGHTS.KE723, no: "KE723" }, ret: { ...FLIGHTS.KE724, no: "KE724" },
    origin: "home", mode: "bus", lodg: [nbx, { ...nbx }], budget: null,
    exp: [
      mkExp(seq, 418000, "KRW", "항공", { pre: true, memo: "KE723·KE724 왕복" }),
      mkExp(seq, 271000, "KRW", "숙소", { pre: true, memo: "난바 크로스 호텔 2박" }),
      mkExp(seq, 4400, "JPY", "교통", { pre: true, memo: "간사이 라피트 왕복 (미리 구매)" }),
    ],
    lsame: [null, false, true], lres: { 1: { ci: "15:00", co: "11:00", no: "NBX-284713" } }, pack: pack0([0, 4]),
    mem: { p: {}, d: {} }, organized: false, dismissed: [], items: INITIAL.map((p) => mkItem(seq, p)),
  };
  (
    [["p3", 1, "eve", null, null], ["k2", 2, "am", "10:00", "12:00"], ["p4", 3, "am", null, null]] as [string, number, BlockKey, string | null, string | null][]
  ).forEach(([p, d, b, s, e]) => t.items.push(mkItem(seq, p, d, b, "plan", { main: true, time: s, tend: e })));
  if (org) organize(t);
  return t;
}

export interface SeedData {
  trips: Trip[];
  places: MyPlace[];
  me: Me;
  seq: Seq;
}

export function seed(mode: UserMode): SeedData {
  const seq: Seq = { uid: 0, exp: 0 };
  if (mode === "new") return { trips: [], places: [], me: { name: "", passport: "" }, seq };
  return {
    trips: [osaka(seq, mode === "org"), ...archives(seq)],
    places: [
      { id: "home", name: "집", addr: "서울 성동구 성수동", lat: 37.5446, lng: 127.056, def: true },
      { id: "work", name: "회사", addr: "서울 강남구 역삼동", lat: 37.5007, lng: 127.0365, def: false },
    ],
    me: { name: "소루", passport: "2029-04-30" },
    seq,
  };
}
