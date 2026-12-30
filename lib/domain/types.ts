export type BlockKey = "am" | "lunch" | "pm" | "eve" | "night";
export type Cat = "meal" | "sight" | "cafe" | "shop" | "view" | "snack";
export type Cur = "JPY" | "VND" | "KRW";
export type ExpCat = "항공" | "숙소" | "식비" | "교통" | "입장료" | "쇼핑" | "기타";
export type Mode = "car" | "bus" | "subway";

export interface BlockDef {
  k: BlockKey;
  n: string;
  r: string;
  s: number;
  e: number;
  cap: number;
  c: string;
  meal?: boolean;
}

export interface Place {
  id: string;
  city: string;
  name: string;
  kw: string[];
  cat: Cat;
  area: string;
  pref: BlockKey[];
  dur: number;
  lat: number;
  lng: number;
  /** 아래는 구글 장소에서 온 경우에만 */
  addr?: string;
  rating?: number;
  nrat?: number;
  /** Places 사진 이름 (places/…/photos/…) */
  photo?: string;
  gmap?: string;
}

export interface Flight {
  no: string;
  from: string;
  ft: string;
  dep: string;
  to: string;
  arr: string;
}

export type ItemStatus = "saved" | "plan" | "pass";

/** 여행에 담긴 장소 하나 (SavedPlace) */
export interface Item {
  uid: number;
  pid: string;
  day: number | null;
  block: BlockKey | null;
  time: string | null;
  tend: string | null;
  status: ItemStatus;
  main: boolean;
}

export interface Lodging {
  name: string;
  addr: string;
  area: string;
  lat: number;
  lng: number;
  rec?: boolean;
}

export interface Expense {
  id: number;
  amt: number;
  cur: Cur;
  cat: ExpCat;
  pay: "card" | "cash";
  day: number | null;
  pid: string;
  memo: string;
  pre: boolean;
}

export interface Photo {
  g?: string;
  url?: string;
}
export interface Memory {
  ph: Photo[];
  memo: string;
}

export interface PackItem {
  id: number;
  n: string;
  done: boolean;
}

export interface Reservation {
  ci: string;
  co: string;
  no: string;
}

export interface MyPlace {
  id: string;
  name: string;
  addr: string;
  lat: number;
  lng: number;
  def: boolean;
}

export interface Trip {
  id: string;
  city: string;
  start: string;
  end: string;
  out: Flight | null;
  ret: Flight | null;
  origin: string | null;
  originCustom?: MyPlace | null;
  mode: Mode;
  /** 박별 숙소 (index = 박-1) */
  lodg: (Lodging | null)[];
  /** lsame[k] = k박이 앞 박과 같은 숙소 */
  lsame: (boolean | null)[];
  lres: Record<number, Reservation>;
  pack: PackItem[];
  mem: { p: Record<number, Memory>; d: Record<number, Memory> };
  budget: number | null;
  exp: Expense[];
  organized: boolean;
  dismissed: string[];
  items: Item[];
}

export interface Me {
  name: string;
  passport: string;
}

export interface Clock {
  date: string;
  h: number;
  m: number;
}

export interface DayInfo {
  d: number;
  iso: string;
  date: string;
  dow: string;
}

export interface Fixed {
  d: number;
  b: BlockKey;
  off?: boolean;
  name?: string;
  sub?: string;
  ap?: string;
}

/** 하루 순서의 한 칸: 장소 · 고정 일정 · 숙소 */
export type Node = { it: Item } | { fx: { ap: string; name?: string; sub?: string } } | { lodg: Lodging };

export interface Gap {
  id: string;
  t: string;
  s: string;
  a: string;
  x?: string;
  k?: number;
  d?: number;
}
