"use client";
/**
 * 앱 상태 저장소 (zustand + immer). 데이터는 기기(localStorage)에 저장된다.
 * 화면 상태(탭·쌓인 화면·편집 중 값·시트·토스트)는 저장하지 않는다.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { B, BLOCKS, CAT2E, CITY_C, KR_GEO, LOCAL_GEO, PM, registerPlace } from "./domain/data";
import { geocodeAddr, searchPlaces } from "./google/client";
import {
  J, NOW, RO, autoPlace, blocked, budgetOf, curOf, days, findFlight, findPlaces, fmt, fx, geocode, linkPlaces, load, mainsOf, nextBlock,
  nightsN, organize, P, pack0, pd, put, reconcile, recommendArea, setClock, setLodg, spentSum, status, todayIdx, toKRW, won, inBlock,
} from "./domain/engine";
import { mkExp, mkItem, seed, type Seq, type UserMode } from "./domain/seed";
import type { BlockKey, Cur, ExpCat, Item, Me, Memory, Mode, MyPlace, Photo, Place, Trip } from "./domain/types";

export type View =
  | { v: "place"; u: number }
  | { v: "lodging" }
  | { v: "collect" }
  | { v: "create" }
  | { v: "archive"; id: string }
  | { v: "out" }
  | { v: "setup"; step: number }
  | { v: "main"; d: number }
  | { v: "money" };
export type Tab = "plan" | "info" | "memory" | "my";

export type Sheet =
  | { kind: "tripswitch" }
  | { kind: "pick"; ids: string[]; title: string; sub: string; mode: "one" | "multi" | "main"; d?: number }
  | { kind: "daypick"; u: number; mode: "move" | "readd" }
  | { kind: "exp"; cur: Cur; cat: ExpCat; pay: "card" | "cash"; day: string; pid: string }
  | { kind: "mem"; k: "p" | "d"; id: number; ph: Photo[]; memo: string }
  | { kind: "reorg" };

export interface Toast {
  id: number;
  msg: string;
  undo?: () => void;
}

interface Data {
  trips: Trip[];
  places: MyPlace[];
  me: Me;
  seq: Seq;
  lastMode: Mode;
  sim: string;
  umode: UserMode;
  /** 일정에 담긴 구글 장소 (저장할 때 trips에서 모아 넣는다) */
  gp?: Record<string, Place>;
}
interface UI {
  cur: string | null;
  tab: Tab;
  stack: View[];
  view: "detail" | "order";
  cardIdx: number;
  target: { d: number; b: BlockKey } | null;
  err: string;
  createErr: string;
  sheet: Sheet | null;
  toast: Toast | null;
  fEdit: Partial<Record<"out" | "ret", boolean>>;
  fErr: Partial<Record<"out" | "ret", string>>;
  newOrigin: boolean;
  plErr: string;
  mpend: { d: number; pid: string; b: BlockKey | null; s?: string; e?: string } | null;
  mErr: Record<number, string>;
  lEdit: Record<number, boolean>;
  lErr: Record<number, string>;
  bEdit: boolean;
  rEdit: Record<number, boolean>;
  meEdit: boolean;
  hydrated: boolean;
  /** 구글 검색 중 */
  busy: boolean;
}
type State = Data & UI & Actions;

const uiInit = (): UI => ({
  cur: null, tab: "plan", stack: [], view: "detail", cardIdx: 0, target: null, err: "", createErr: "", sheet: null, toast: null,
  fEdit: {}, fErr: {}, newOrigin: false, plErr: "", mpend: null, mErr: {}, lEdit: {}, lErr: {}, bEdit: false, rEdit: {}, meEdit: false,
  hydrated: false, busy: false,
});
const clearEdit = (s: State) => {
  s.fEdit = {};
  s.fErr = {};
  s.newOrigin = false;
  s.mpend = null;
  s.mErr = {};
  s.lEdit = {};
};
export const curTrip = (s: Pick<State, "trips" | "cur">) => s.trips.find((t) => t.id === s.cur) || null;
const byU = (t: Trip, u: number) => t.items.find((i) => i.uid === u)!;
const top = (s: State) => s.stack[s.stack.length - 1];

/** 시작 화면 규칙: 진행 중 > 가장 가까운 다가오는 여행, 없으면 일정 탭의 여행 만들기 */
function landing(s: State) {
  const act = s.trips.filter((t) => status(t) !== "ended").sort((a, b) => a.start.localeCompare(b.start));
  s.stack = [];
  s.target = null;
  s.err = "";
  s.sheet = null;
  s.tab = "plan";
  if (act.length) {
    const t = act.find((x) => status(x) === "on") || act[0];
    s.cur = t.id;
    s.cardIdx = Math.max(0, (todayIdx(t) || 1) - 1);
  } else s.cur = null;
}

let toastSeq = 0;

/** 일정에 담긴 구글 장소만 모아 저장한다 (검색 후보로만 본 곳은 버림) */
function keptPlaces(trips: Trip[]) {
  const out: Record<string, Place> = {};
  for (const t of trips) for (const i of t.items) if (i.pid.startsWith("g:") && PM[i.pid]) out[i.pid] = PM[i.pid];
  return out;
}
/** 한국 출발지 검색 기준점 (서울) */
const KR_C: [number, number] = [37.5665, 126.978];

interface Actions {
  notify: (msg: string, undo?: () => void) => void;
  dropToast: () => void;
  undoToast: () => void;
  closeSheet: () => void;
  // 이동
  setTab: (t: Tab) => void;
  push: (v: View) => void;
  back: () => void;
  openCollect: () => void;
  openTripSwitch: () => void;
  openTrip: (id: string) => void;
  newTrip: () => void;
  setView: (v: "detail" | "order") => void;
  setCardIdx: (i: number) => void;
  // 담기
  recognize: (q: string) => Promise<unknown>;
  addPlace: (pid: string) => void;
  pickMulti: (ids: string[]) => void;
  untarget: () => void;
  organize: (again?: boolean) => void;
  askReorg: () => void;
  fill: (u: number) => void;
  // 일정 조정
  setBlock: (u: number, b: BlockKey) => void;
  setTime: (u: number, v: string) => void;
  toMain: (u: number) => void;
  defer: (u: number) => void;
  pass: (u: number) => void;
  askDay: (u: number, mode: "move" | "readd") => void;
  dayPick: (u: number, d: number) => void;
  dropItem: (u: number, d: number, b: BlockKey, beforeU: number | null) => void;
  // 확인할 것
  gapFill: (id: string) => void;
  dismiss: (id: string) => void;
  // 메인 여행지
  mainFind: (d: number, q: string) => Promise<unknown>;
  startMain: (d: number, pid: string) => void;
  mainBlock: (b: BlockKey, s: string, e: string) => void;
  mainCancel: () => void;
  mainAdd: (d: number, s: string, e: string) => void;
  mainRm: (u: number) => void;
  // 여행 만들기 · 뼈대
  createTrip: (city: string, s: string, e: string) => void;
  setupStep: (dir: 1 | -1, skip?: boolean) => void;
  // 항공 · 가는 길
  setFEdit: (dir: "out" | "ret", on: boolean) => void;
  flightSave: (dir: "out" | "ret", raw: string) => void;
  setOrigin: (id: string) => void;
  setNewOrigin: (on: boolean) => void;
  originSave: (name: string, addr: string, save: boolean) => Promise<string | null>;
  setMode: (m: Mode) => void;
  // 숙소
  setLsame: (k: number, on: boolean) => void;
  setLEdit: (k: number) => void;
  lodgRec: () => void;
  lodgSave: (k: number, name: string, addr: string) => Promise<unknown>;
  setREdit: (k: number) => void;
  resSave: (k: number, ci: string, co: string, no: string) => void;
  // 준비물
  packToggle: (id: number, on: boolean) => void;
  packDel: (id: number) => void;
  packAdd: (n: string) => void;
  // 경비
  openMoney: () => void;
  exNew: (day: string, pid?: string) => void;
  exOpt: (k: "cur" | "cat" | "pay", v: string) => void;
  exSave: (amt: number, day: string, pid: string, memo: string) => void;
  exDel: (id: number) => void;
  setBEdit: (on: boolean) => void;
  budgetSave: (v: number) => void;
  budgetAuto: () => void;
  // 추억
  memOpen: (k: "p" | "d", id: number) => void;
  memPhotoAdd: (ph: Photo[]) => void;
  memPhotoDel: (i: number) => void;
  memMemo: (memo: string) => void;
  memSave: () => void;
  // 마이
  setMeEdit: (on: boolean) => void;
  meSave: (name: string, passport: string) => void;
  placeAdd: (name: string, addr: string) => Promise<unknown>;
  placeDef: (id: string) => void;
  placeDel: (id: string) => void;
  // 시연 설정
  setSim: (sim: string) => void;
  resetUser: (mode: UserMode) => void;
  onHydrated: () => void;
}

const initial = seed("org");

export const useApp = create<State>()(
  persist(
    immer((set, get) => {
      /** 지금 보는 여행의 items 스냅숏 → 되돌리기 */
      const snapUndo = (tid: string) => {
        const t = get().trips.find((x) => x.id === tid)!;
        const snap = JSON.stringify(t.items);
        return () =>
          set((s) => {
            const tt = s.trips.find((x) => x.id === tid);
            if (tt) tt.items = JSON.parse(snap);
          });
      };
      const toast = (s: State, msg: string, undo?: () => void) => {
        s.toast = { id: ++toastSeq, msg, undo };
      };
      /** 구글 장소 검색 → 쓸 수 없으면 시연용 더미 검색 */
      const findAny = async (q: string, city: string): Promise<Place[]> => {
        set((s) => void (s.busy = true));
        const g = await searchPlaces(q, city);
        set((s) => void (s.busy = false));
        if (!g) return findPlaces(q, city);
        g.forEach(registerPlace);
        return g;
      };
      /** 주소 → 좌표. 구글을 쓸 수 없으면 더미 지명 사전으로 */
      const geoAny = async (q: string, dict: [string, number, number][], near?: [number, number]) => {
        set((s) => void (s.busy = true));
        const g = await geocodeAddr(q, near);
        set((s) => void (s.busy = false));
        if (g === undefined) return geocode(q, dict);
        return g && { key: g.area || q, lat: g.lat, lng: g.lng };
      };
      const withTrip = (fn: (s: State, t: Trip) => void) =>
        set((s) => {
          const t = curTrip(s);
          if (t) fn(s, t);
        });
      const tid = () => get().cur!;

      return {
        ...initial,
        lastMode: "bus" as Mode,
        sim: "pre",
        umode: "org" as UserMode,
        ...uiInit(),

        notify: (msg, undo) => set((s) => toast(s, msg, undo)),
        dropToast: () => set((s) => void (s.toast = null)),
        undoToast: () => {
          const u = get().toast?.undo;
          set((s) => void (s.toast = null));
          u?.();
        },
        closeSheet: () => set((s) => void (s.sheet = null)),

        setTab: (tab) =>
          set((s) => {
            s.tab = tab;
            s.stack = [];
            s.sheet = null;
            clearEdit(s);
            const t = curTrip(s);
            if (tab === "plan" && t) s.cardIdx = Math.max(0, (todayIdx(t) || 1) - 1);
          }),
        push: (v) =>
          set((s) => {
            clearEdit(s);
            s.stack.push(v);
          }),
        back: () =>
          set((s) => {
            clearEdit(s);
            s.stack.pop();
          }),
        openCollect: () =>
          set((s) => {
            s.err = "";
            if (s.tab !== "plan") {
              s.tab = "plan";
              s.stack = [];
            }
            clearEdit(s);
            s.stack.push({ v: "collect" });
          }),
        openTripSwitch: () => set((s) => void (s.sheet = { kind: "tripswitch" })),
        openTrip: (id) =>
          set((s) => {
            s.sheet = null;
            s.cur = id;
            s.tab = "plan";
            s.stack = [];
            const t = curTrip(s)!;
            s.cardIdx = Math.max(0, (todayIdx(t) || 1) - 1);
          }),
        newTrip: () =>
          set((s) => {
            s.sheet = null;
            s.createErr = "";
            clearEdit(s);
            s.stack.push({ v: "create" });
          }),
        setView: (v) => set((s) => void (s.view = v)),
        setCardIdx: (i) => set((s) => void (s.cardIdx = i)),

        /* ---------- 담기 ---------- */
        recognize: async (raw) => {
          const q = raw.trim();
          const s0 = get();
          const t = curTrip(s0);
          if (!t || !q || s0.busy) return;
          set((s) => void (s.err = ""));
          if (/^https?:\/\//i.test(q)) {
            const c = linkPlaces(q, t.city);
            if (!c.length) return set((s) => void (s.err = "링크에서 장소를 찾지 못했어요. 가게 이름을 직접 적어 주세요."));
            return set((s) => void (s.sheet = { kind: "pick", ids: c.map((p) => p.id), title: "링크 속 글에서 찾은 장소예요", sub: "담을 곳을 모두 골라 주세요", mode: "multi" }));
          }
          const c = await findAny(q, t.city);
          if (!c.length)
            return set((s) => void (s.err = `'${q}'에 맞는 장소를 ${t.city} 주변에서 찾지 못했어요. 가게 이름이나 지역을 같이 적어 보세요.`));
          if (c.length === 1) return get().addPlace(c[0].id);
          set((s) => void (s.sheet = { kind: "pick", ids: c.map((p) => p.id), title: `'${q}' 어느 곳인가요?`, sub: "비슷한 곳이 여러 개 있어요", mode: "one" }));
        },
        addPlace: (pid) =>
          withTrip((s, t) => {
            s.sheet = null;
            const name = PM[pid].name;
            if (t.items.some((i) => i.pid === pid && i.status !== "pass")) return toast(s, `${J(name, "은", "는")} 이미 담겨 있어요`);
            const ex = t.items.find((i) => i.pid === pid && i.status === "pass");
            if (ex) t.items.splice(t.items.indexOf(ex), 1);
            const it = mkItem(s.seq, pid);
            t.items.push(it);
            const added = t.items[t.items.length - 1];
            if (s.target) {
              const { d, b } = s.target;
              s.target = null;
              put(t, added, d, b);
              toast(s, `${J(name, "을", "를")} ${d}일차 ${B(b).n}에 넣었어요`);
            } else toast(s, `${J(name, "을", "를")} 담았어요${t.organized ? " · 일정엔 아직 없어요" : ""}`);
          }),
        pickMulti: (ids) => {
          ids.forEach((id) => get().addPlace(id));
          if (ids.length > 1) get().notify(`${ids.length}곳을 담았어요`);
        },
        untarget: () => set((s) => void (s.target = null)),
        organize: (again) =>
          withTrip((s, t) => {
            organize(t);
            s.sheet = null;
            s.tab = "plan";
            s.stack = [];
            s.cardIdx = 0;
            toast(s, again ? "다시 정리했어요" : `${t.items.filter((i) => i.status === "plan" && !i.main).length}곳을 메인 여행지 주변으로 정리했어요`);
          }),
        askReorg: () => set((s) => void (s.sheet = { kind: "reorg" })),
        fill: (u) =>
          withTrip((s, t) => {
            const it = byU(t, u);
            if (autoPlace(t, it, days(t).map((x) => x.d))) toast(s, `${J(P(it).name, "을", "를")} ${it.day}일차 ${B(it.block!).n}에 넣었어요`);
            else toast(s, "맞는 빈 자리가 없어요 · 일정표에서 직접 옮겨 주세요");
          }),

        /* ---------- 일정 조정 ---------- */
        setBlock: (u, b) => {
          const undo = snapUndo(tid());
          withTrip((s, t) => {
            const it = byU(t, u);
            if (b === it.block) return;
            t.items.splice(t.items.indexOf(it), 1);
            it.block = b;
            let cl = false;
            if (it.time) {
              const h = +it.time.slice(0, 2);
              if (h < B(b).s || h >= B(b).e) {
                it.time = null;
                cl = true;
              }
            }
            t.items.push(it);
            toast(s, `${RO(B(b).n)} 옮겼어요${cl ? " · 정해둔 시간은 지웠어요" : ""}`, undo);
          });
        },
        setTime: (u, v) =>
          withTrip((s, t) => {
            const it = byU(t, u);
            if (!v) {
              it.time = null;
              return toast(s, "상세 시간을 지웠어요");
            }
            const h = +v.slice(0, 2),
              bl = BLOCKS.find((b) => h >= b.s && h < b.e);
            if (!bl) return toast(s, "09:00부터 22:59 사이로 넣어 주세요");
            const f = fx(t, it.day!, bl.k);
            if (f) return toast(s, f.off ? "그 시간은 도착 전이거나 출발 후예요" : `그 시간엔 '${f.name}' 일정이 있어요`);
            const moved = bl.k !== it.block;
            it.time = v;
            if (moved) {
              it.block = bl.k;
              t.items.splice(t.items.indexOf(it), 1);
              t.items.push(it);
            }
            toast(s, moved ? `${v}에 맞춰 ${RO(bl.n)} 옮겼어요` : `${v}로 정했어요`);
          }),
        toMain: (u) =>
          withTrip((s, t) => {
            const it = byU(t, u);
            if (mainsOf(t, it.day!).length >= 2) return;
            it.main = true;
            s.stack.pop();
            toast(s, `★ ${J(P(it).name, "을", "를")} ${it.day}일차 메인으로 정했어요`);
          }),
        defer: (u) => {
          const undo = snapUndo(tid());
          withTrip((s, t) => {
            const it = byU(t, u);
            const nb = nextBlock(t, it.day!, it.block!);
            if (!nb) return;
            const name = P(it).name,
              hadT = !!it.time;
            it.time = null;
            it.tend = null;
            it.block = nb;
            t.items.splice(t.items.indexOf(it), 1);
            const fi = t.items.findIndex((i) => i.status === "plan" && i.day === it.day && i.block === nb);
            t.items.splice(fi < 0 ? t.items.length : fi, 0, it);
            const pushed: string[] = [];
            let b: BlockKey | null = nb;
            while (b && load(t, it.day!, b) > B(b).cap) {
              const l = inBlock(t, it.day!, b).filter((i) => !i.time && !i.main && i.uid !== it.uid);
              const n2 = nextBlock(t, it.day!, b);
              if (!l.length || !n2) break;
              const v = l[l.length - 1];
              v.block = n2;
              t.items.splice(t.items.indexOf(v), 1);
              const f2 = t.items.findIndex((i) => i.status === "plan" && i.day === it.day && i.block === n2);
              t.items.splice(f2 < 0 ? t.items.length : f2, 0, v);
              pushed.push(`${P(v).name} → ${B(n2).n}`);
              b = n2;
            }
            toast(s, `${J(name, "을", "를")} ${RO(B(nb).n)} 미뤘어요${hadT ? " · 정해둔 시간은 지웠어요" : ""}${pushed.length ? " · 같이 밀림: " + pushed.join(", ") : ""}`, undo);
          });
        },
        pass: (u) => {
          const undo = snapUndo(tid());
          withTrip((s, t) => {
            const it = byU(t, u);
            Object.assign(it, { status: "pass", day: null, block: null, time: null, tend: null, main: false });
            const v = top(s);
            if (v && (v.v === "place" || v.v === "main")) s.stack.pop();
            toast(s, `${J(P(it).name, "은", "는")} 못 간 곳에 담아뒀어요`, undo);
          });
        },
        askDay: (u, mode) => set((s) => void (s.sheet = { kind: "daypick", u, mode })),
        dayPick: (u, d) => {
          const undo = snapUndo(tid());
          withTrip((s, t) => {
            s.sheet = null;
            const it = byU(t, u),
              p = P(it);
            it.main = false;
            if (!autoPlace(t, it, [d])) {
              const bk = p.pref.find((k) => !blocked(t, d, k)) || BLOCKS.find((bl) => !blocked(t, d, bl.k))!.k;
              put(t, it, d, bk);
              toast(s, `${d}일차엔 빈 자리가 없어 ${B(bk).n}에 넣었어요 · 빡빡해요`, undo);
            } else toast(s, `${J(p.name, "을", "를")} ${d}일차 ${B(it.block!).n}에 넣었어요`, undo);
          });
        },
        dropItem: (u, d, b, beforeU) => {
          const undo = snapUndo(tid());
          withTrip((s, t) => {
            const it = byU(t, u);
            if (it.day !== d) return toast(s, "다른 날로는 [다른 날로 넘기기]로 옮겨 주세요");
            if (blocked(t, d, b)) return toast(s, "고정 일정이 있는 시간대예요");
            t.items.splice(t.items.indexOf(it), 1);
            it.block = b;
            if (it.time) {
              const h = +it.time.slice(0, 2);
              if (h < B(b).s || h >= B(b).e) it.time = null;
            }
            const tg = beforeU != null && beforeU !== u ? t.items.find((i) => i.uid === beforeU) : null;
            if (tg) t.items.splice(t.items.indexOf(tg), 0, it);
            else t.items.push(it);
            toast(s, `${J(P(it).name, "을", "를")} ${RO(B(b).n)} 옮겼어요`, undo);
          });
        },

        /* ---------- 확인할 것 ---------- */
        gapFill: (g) =>
          set((s) => {
            clearEdit(s);
            if (g.startsWith("main-")) return void s.stack.push({ v: "main", d: +g.split("-")[1] });
            if (g.startsWith("lodg-")) return void s.stack.push({ v: "lodging" });
            const [d, b] = g.split("-");
            s.target = { d: +d, b: b as BlockKey };
            s.tab = "plan";
            s.err = "";
            s.stack = [{ v: "collect" }];
          }),
        dismiss: (id) => withTrip((_s, t) => void t.dismissed.push(id)),

        /* ---------- 메인 여행지 ---------- */
        mainFind: async (d, q) => {
          const t = curTrip(get());
          if (!t || !q.trim() || get().busy) return;
          const c = await findAny(q.trim(), t.city);
          if (!c.length) return set((s) => void (s.mErr[d] = `'${q}'에 맞는 곳을 ${t.city} 주변에서 찾지 못했어요.`));
          if (c.length === 1) return get().startMain(d, c[0].id);
          set((s) => void (s.sheet = { kind: "pick", ids: c.map((p) => p.id), title: `'${q}' 어느 곳인가요?`, sub: `${d}일차 메인 여행지로 정할 곳을 골라 주세요`, mode: "main", d }));
        },
        startMain: (d, pid) =>
          withTrip((s, t) => {
            s.sheet = null;
            const p = PM[pid];
            const b = p.pref.find((k) => !blocked(t, d, k)) || BLOCKS.find((bl) => !blocked(t, d, bl.k))?.k || null;
            s.mpend = { d, pid, b };
            s.mErr[d] = "";
          }),
        mainBlock: (b, st, e) =>
          set((s) => {
            if (s.mpend) Object.assign(s.mpend, { b, s: st, e });
          }),
        mainCancel: () => set((s) => void (s.mpend = null)),
        mainAdd: (d, st, e) =>
          withTrip((s, t) => {
            const pend = s.mpend;
            if (!pend) return;
            pend.s = st;
            pend.e = e;
            if (!pend.b) return void (s.mErr[d] = "시간대를 골라 주세요.");
            const bl = B(pend.b);
            if (st) {
              const h = +st.slice(0, 2);
              if (h < bl.s || h >= bl.e) return void (s.mErr[d] = `${bl.n}(${bl.r}) 안의 시각으로 넣어 주세요.`);
            }
            if (e && !st) return void (s.mErr[d] = "시작 시각부터 넣어 주세요.");
            if (e && st && e <= st) return void (s.mErr[d] = "끝 시각이 시작 시각보다 늦어야 해요.");
            if (mainsOf(t, d).length >= 2) return void (s.mErr[d] = "메인은 하루 최대 2곳이에요.");
            let m = t.items.find((i) => i.pid === pend.pid);
            if (!m) {
              t.items.push(mkItem(s.seq, pend.pid));
              m = t.items[t.items.length - 1];
            }
            const wasOther = m.main && m.day !== d;
            Object.assign(m, { status: "plan", main: true, day: d, block: pend.b, time: st || null, tend: e || null });
            t.items.splice(t.items.indexOf(m), 1);
            t.items.push(m);
            const name = PM[pend.pid].name;
            s.mpend = null;
            s.mErr[d] = "";
            reconcile(t);
            toast(s, `★ ${J(name, "을", "를")} ${d}일차 ${bl.n} 메인으로 정했어요${wasOther ? " · 다른 날에서 옮겼어요" : ""}`);
          }),
        mainRm: (u) => {
          const undo = snapUndo(tid());
          withTrip((s, t) => {
            const it = byU(t, u);
            it.main = false;
            it.tend = null;
            if (!t.organized) Object.assign(it, { status: "saved", day: null, block: null, time: null });
            toast(s, `${J(P(it).name, "을", "를")} 메인에서 뺐어요${t.organized ? " · 일정에는 그대로 있어요" : " · 담은 곳에 남아 있어요"}`, undo);
          });
        },

        /* ---------- 여행 만들기 · 뼈대 ---------- */
        createTrip: (city, st, e) =>
          set((s) => {
            const n = NOW().date;
            let err = "";
            if (!st || !e) err = "가는 날과 오는 날을 모두 골라 주세요.";
            else if (st < n) err = "가는 날은 오늘 이후로 골라 주세요.";
            else if (e < st) err = "오는 날이 가는 날보다 빨라요.";
            else if ((pd(e).getTime() - pd(st).getTime()) / 86400000 > 13) err = "여행은 최대 14일까지 만들 수 있어요.";
            else if (s.trips.some((t) => status(t) !== "ended" && !(e < t.start || st > t.end))) err = "같은 기간에 다른 여행이 있어요.";
            if (err) return void (s.createErr = err);
            const dp = s.places.find((p) => p.def);
            s.createErr = "";
            const t: Trip = {
              id: "t" + Date.now(), city, start: st, end: e, out: null, ret: null, origin: dp ? dp.id : null, mode: s.lastMode,
              lodg: [], lsame: [], lres: {}, pack: pack0(), mem: { p: {}, d: {} }, budget: null, exp: [], organized: false, dismissed: [], items: [],
            };
            const n2 = nightsN(t);
            for (let k = 1; k <= n2; k++) {
              t.lodg.push(null);
              t.lsame[k] = k > 1;
            }
            s.trips.push(t);
            s.cur = t.id;
            s.tab = "plan";
            s.target = null;
            clearEdit(s);
            s.stack = [{ v: "setup", step: 1 }];
            toast(s, `${J(city + " 여행", "을", "를")} 만들었어요. 뼈대부터 잡아 볼게요`);
          }),
        setupStep: (dir, skip) =>
          set((s) => {
            const v = top(s);
            if (!v || v.v !== "setup") return;
            clearEdit(s);
            if (dir < 0) return void v.step--;
            if (v.step < 3) return void v.step++;
            s.tab = "plan";
            s.stack = [{ v: "collect" }];
            toast(s, skip ? "남은 건 [여행 정보] › 확인할 것에 모아 뒀어요. 가고 싶은 곳을 담아 보세요" : "뼈대를 만들었어요. 이제 가고 싶은 곳을 담아 보세요");
          }),

        /* ---------- 항공 · 가는 길 ---------- */
        setFEdit: (dir, on) =>
          set((s) => {
            s.fEdit[dir] = on;
            s.fErr[dir] = "";
          }),
        flightSave: (dir, raw) =>
          withTrip((s, t) => {
            const r = findFlight(raw, dir, t.city);
            if ("err" in r) return void (s.fErr[dir] = r.err);
            t[dir] = r.f;
            s.fEdit[dir] = false;
            s.fErr[dir] = "";
            const n = reconcile(t);
            toast(s, `${r.f.no} · ${r.f.from} ${r.f.dep} → ${r.f.to} ${r.f.arr}로 넣었어요${n ? ` · ${n}곳이 비행 시간과 겹쳐 담기로 옮겼어요` : ""}`);
          }),
        setOrigin: (id) =>
          withTrip((s, t) => {
            t.origin = id;
            t.originCustom = null;
            s.newOrigin = false;
          }),
        setNewOrigin: (on) => set((s) => void (s.newOrigin = on)),
        originSave: async (name, addr, save) => {
          if (!name.trim() || !addr.trim()) return "이름과 주소를 모두 넣어 주세요.";
          const g = await geoAny(addr, KR_GEO, KR_C);
          if (!g) return "주소를 찾지 못했어요. 구·동 이름까지 넣어 주세요.";
          withTrip((s, t) => {
            const pl: MyPlace = { id: "pl" + Date.now(), name: name.trim(), addr: addr.trim(), lat: g.lat, lng: g.lng, def: !s.places.length };
            if (save) {
              s.places.push(pl);
              t.origin = pl.id;
              t.originCustom = null;
            } else t.originCustom = { ...pl, id: "custom" };
            s.newOrigin = false;
            toast(s, `${J(pl.name, "을", "를")} 출발지로 정했어요`);
          });
          return null;
        },
        setMode: (m) =>
          withTrip((s, t) => {
            t.mode = m;
            s.lastMode = m;
          }),

        /* ---------- 숙소 ---------- */
        setLsame: (k, on) =>
          withTrip((s, t) => {
            t.lsame[k] = on;
            if (on) setLodg(t, k, t.lodg[k - 2] ? { ...t.lodg[k - 2]! } : null);
            else s.lEdit[k] = true;
          }),
        setLEdit: (k) => set((s) => void (s.lEdit[k] = true)),
        lodgRec: () =>
          withTrip((s, t) => {
            const rec = recommendArea(t);
            if (!rec) return;
            for (let k = 1; k <= nightsN(t); k++)
              if (!t.lodg[k - 1]) t.lodg[k - 1] = { name: "", addr: "", area: rec.area, lat: rec.lat, lng: rec.lng, rec: true };
            toast(s, `비어 있던 박을 ${rec.area} 근처로 뒀어요 · 숙소를 예약하면 이름을 넣어 주세요`);
          }),
        lodgSave: async (k, nm, ad) => {
          const t0 = curTrip(get());
          if (!t0) return;
          if (!ad) return set((s) => void (s.lErr[k] = "주소를 넣어 주세요. 숙소 위치로 하루의 시작과 끝을 계산해요."));
          const g = await geoAny(nm ? `${nm} ${ad}` : ad, LOCAL_GEO, CITY_C[t0.city]);
          withTrip((s, t) => {
            if (!g) return void (s.lErr[k] = "주소를 찾지 못했어요. 역 이름이나 동네 이름을 같이 넣어 주세요.");
            s.lErr[k] = "";
            setLodg(t, k, { name: nm, addr: ad, area: g.key, lat: g.lat, lng: g.lng });
            s.lEdit[k] = false;
            toast(s, `${k}박 숙소를 ${nm ? `'${nm}'` : ad}로 정했어요 · ${g.key} 기준으로 계산해요`);
          });
        },
        setREdit: (k) => set((s) => void (s.rEdit[k] = true)),
        resSave: (k, ci, co, no) =>
          withTrip((s, t) => {
            t.lres[k] = { ci, co, no: no.trim() };
            s.rEdit[k] = false;
            toast(s, "예약 정보를 저장했어요");
          }),

        /* ---------- 준비물 ---------- */
        packToggle: (id, on) =>
          withTrip((_s, t) => {
            const x = t.pack.find((p) => p.id === id);
            if (x) x.done = on;
          }),
        packDel: (id) => {
          const t0 = curTrip(get())!;
          const snap = JSON.stringify(t0.pack),
            id0 = t0.id;
          withTrip((s, t) => {
            const i = t.pack.findIndex((p) => p.id === id),
              x = t.pack[i];
            t.pack.splice(i, 1);
            toast(s, `${J(x.n, "을", "를")} 뺐어요`, () =>
              set((s2) => {
                const tt = s2.trips.find((y) => y.id === id0);
                if (tt) tt.pack = JSON.parse(snap);
              }),
            );
          });
        },
        packAdd: (n) =>
          withTrip((s, t) => {
            if (!n.trim()) return;
            t.pack.push({ id: Date.now(), n: n.trim(), done: false });
            toast(s, `${J(n.trim(), "을", "를")} 준비물에 넣었어요`);
          }),

        /* ---------- 경비 ---------- */
        openMoney: () =>
          set((s) => {
            s.bEdit = false;
            clearEdit(s);
            s.stack.push({ v: "money" });
          }),
        exNew: (day, pid = "") =>
          withTrip((s, t) => {
            s.sheet = { kind: "exp", cur: curOf(t), cat: pid ? CAT2E[PM[pid].cat] || "기타" : day === "pre" ? "항공" : "식비", pay: "card", day, pid };
          }),
        exOpt: (k, v) =>
          set((s) => {
            if (s.sheet?.kind === "exp") (s.sheet as Record<string, unknown>)[k] = v;
          }),
        exSave: (amt, day, pid, memo) =>
          withTrip((s, t) => {
            const E = s.sheet;
            if (E?.kind !== "exp") return;
            t.exp.push(mkExp(s.seq, amt, E.cur, E.cat, { pay: E.pay, day: day === "pre" ? null : +day, pre: day === "pre", pid, memo: memo.trim() }));
            s.sheet = null;
            toast(s, `${fmt(amt, E.cur)}${E.cur !== "KRW" ? ` (${won(toKRW(amt, E.cur))})` : ""} ${E.cat} 기록했어요 · 남은 예산 ${won(budgetOf(t).v - spentSum(t))}`);
          }),
        exDel: (id) => {
          const t0 = curTrip(get())!;
          const snap = JSON.stringify(t0.exp),
            id0 = t0.id;
          withTrip((s, t) => {
            const i = t.exp.findIndex((e) => e.id === id),
              e = t.exp[i];
            t.exp.splice(i, 1);
            toast(s, `${fmt(e.amt, e.cur)} 기록을 지웠어요`, () =>
              set((s2) => {
                const tt = s2.trips.find((y) => y.id === id0);
                if (tt) tt.exp = JSON.parse(snap);
              }),
            );
          });
        },
        setBEdit: (on) => set((s) => void (s.bEdit = on)),
        budgetSave: (v) =>
          withTrip((s, t) => {
            t.budget = v;
            s.bEdit = false;
            toast(s, `예산을 ${won(v)}으로 정했어요`);
          }),
        budgetAuto: () =>
          withTrip((s, t) => {
            t.budget = null;
            toast(s, "예산을 앱 추정값으로 되돌렸어요");
          }),

        /* ---------- 추억 ---------- */
        memOpen: (k, id) =>
          withTrip((s, t) => {
            const m: Memory | undefined = t.mem[k][id];
            s.sheet = { kind: "mem", k, id, ph: m ? m.ph.slice() : [], memo: m ? m.memo : "" };
          }),
        memPhotoAdd: (ph) =>
          set((s) => {
            if (s.sheet?.kind === "mem") s.sheet.ph.push(...ph);
          }),
        memPhotoDel: (i) =>
          set((s) => {
            if (s.sheet?.kind === "mem") s.sheet.ph.splice(i, 1);
          }),
        memMemo: (memo) =>
          set((s) => {
            if (s.sheet?.kind === "mem") s.sheet.memo = memo;
          }),
        memSave: () =>
          withTrip((s, t) => {
            const E = s.sheet;
            if (E?.kind !== "mem") return;
            const memo = E.memo.trim();
            if (!memo && !E.ph.length) delete t.mem[E.k][E.id];
            else t.mem[E.k][E.id] = { ph: E.ph, memo };
            s.sheet = null;
            toast(s, memo || E.ph.length ? "추억을 남겼어요" : "기록을 비웠어요");
          }),

        /* ---------- 마이 ---------- */
        setMeEdit: (on) => set((s) => void (s.meEdit = on)),
        meSave: (name, passport) =>
          set((s) => {
            s.me = { name: name.trim(), passport };
            s.meEdit = false;
            toast(s, "내 정보를 저장했어요");
          }),
        placeAdd: async (nm, ad) => {
          if (!nm.trim() || !ad.trim()) return set((s) => void (s.plErr = "이름과 주소를 모두 넣어 주세요."));
          const g = await geoAny(ad, KR_GEO, KR_C);
          set((s) => {
            if (!g) return void (s.plErr = "주소를 찾지 못했어요. 구·동 이름까지 넣어 주세요. (예: 서울 마포구 합정동)");
            s.plErr = "";
            s.places.push({ id: "pl" + Date.now(), name: nm.trim(), addr: ad.trim(), lat: g.lat, lng: g.lng, def: !s.places.length });
            toast(s, `${J(nm.trim(), "을", "를")} 내 장소에 추가했어요`);
          });
        },
        placeDef: (id) =>
          set((s) => {
            s.places.forEach((p) => (p.def = p.id === id));
            toast(s, `${J(s.places.find((p) => p.def)!.name, "을", "를")} 기본 출발지로 정했어요`);
          }),
        placeDel: (id) => {
          const snap = JSON.stringify(get().places);
          set((s) => {
            const i = s.places.findIndex((p) => p.id === id),
              pl = s.places[i];
            s.places.splice(i, 1);
            if (pl.def && s.places.length) s.places[0].def = true;
            s.trips.forEach((tr) => {
              if (tr.origin === pl.id) tr.origin = null;
            });
            toast(s, `${J(pl.name, "을", "를")} 지웠어요`, () => set((s2) => void (s2.places = JSON.parse(snap))));
          });
        },

        /* ---------- 시연 설정 ---------- */
        setSim: (sim) => {
          setClock(sim);
          set((s) => {
            s.sim = sim;
            landing(s);
          });
        },
        resetUser: (mode) =>
          set((s) => {
            const d = seed(mode);
            s.trips = d.trips;
            s.places = d.places;
            s.me = d.me;
            s.seq = d.seq;
            s.umode = mode;
            s.lastMode = "bus";
            clearEdit(s);
            landing(s);
            toast(s, "시연 데이터를 다시 불러왔어요");
          }),
        onHydrated: () => {
          Object.values(get().gp || {}).forEach(registerPlace);
          setClock(get().sim);
          set((s) => {
            landing(s);
            s.hydrated = true;
          });
        },
      };
    }),
    {
      name: "sorubiru-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ trips: s.trips, places: s.places, me: s.me, seq: s.seq, lastMode: s.lastMode, sim: s.sim, umode: s.umode, gp: keptPlaces(s.trips) }),
      onRehydrateStorage: () => (state) => state?.onHydrated(),
    },
  ),
);
