/**
 * Google Places API (New) 서버 전용 래퍼.
 * API 키는 서버 환경 변수(GOOGLE_MAPS_API_KEY)에만 두고 브라우저로 내보내지 않는다.
 */
import type { BlockKey, Cat, Place } from "@/lib/domain/types";

const BASE = "https://places.googleapis.com/v1";
export const serverKey = () => process.env.GOOGLE_MAPS_API_KEY || "";

type LL = { lat: number; lng: number };
interface GAddr {
  longText: string;
  shortText?: string;
  types: string[];
}
export interface GPlace {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude: number; longitude: number };
  types?: string[];
  primaryType?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  photos?: { name: string }[];
  addressComponents?: GAddr[];
}

const FIELDS = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.shortFormattedAddress",
  "places.location",
  "places.types",
  "places.primaryType",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.photos",
  "places.addressComponents",
].join(",");

/** 텍스트 검색: 도시 중심 반경 50km 우선 */
export async function searchText(q: string, near: LL | null, max = 8): Promise<GPlace[]> {
  const body: Record<string, unknown> = { textQuery: q, languageCode: "ko", pageSize: max };
  if (near) body.locationBias = { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 50000 } };
  const r = await fetch(`${BASE}/places:searchText`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": serverKey(), "X-Goog-FieldMask": FIELDS },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`places ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = (await r.json()) as { places?: GPlace[] };
  return j.places || [];
}

/** 사진 이름 → 실제 이미지 주소 (키가 담기지 않은 googleusercontent 주소) */
export async function photoUri(name: string, w: number) {
  const r = await fetch(`${BASE}/${name}/media?maxWidthPx=${w}&skipHttpRedirect=true`, {
    headers: { "X-Goog-Api-Key": serverKey() },
    next: { revalidate: 86400 },
  });
  if (!r.ok) throw new Error(`photo ${r.status}`);
  return ((await r.json()) as { photoUri: string }).photoUri;
}

/* ---------- 구글 장소 → PJ패스 장소 ---------- */
const TYPE_CAT: [RegExp, Cat][] = [
  [/observation_deck|ferris_wheel/, "view"],
  [/cafe|coffee|tea_house/, "cafe"],
  [/bakery|dessert|ice_cream|confectionery|donut|candy|snack/, "snack"],
  [/restaurant|food|meal|bar|pub|izakaya|diner|ramen|sushi/, "meal"],
  [/market|mall|store|shop|department/, "shop"],
];
export function catOf(g: GPlace): Cat {
  const ts = [g.primaryType || "", ...(g.types || [])];
  for (const t of ts) for (const [re, c] of TYPE_CAT) if (re.test(t)) return c;
  return "sight";
}
const PREF: Record<Cat, BlockKey[]> = {
  meal: ["lunch", "eve"],
  cafe: ["pm"],
  snack: ["pm"],
  shop: ["pm"],
  sight: ["am", "pm"],
  view: ["eve", "night"],
};
const DUR: Record<Cat, number> = { meal: 60, cafe: 60, snack: 30, shop: 90, sight: 90, view: 60 };

/** 동네 이름: 동·구 단위 우선, 없으면 짧은 주소 앞부분 */
export function areaOf(g: GPlace) {
  const c = g.addressComponents || [];
  const pick = (...ks: string[]) => ks.map((k) => c.find((x) => x.types.includes(k))?.longText).find(Boolean);
  return (
    pick("neighborhood", "sublocality_level_2", "sublocality_level_1", "sublocality", "administrative_area_level_2", "locality") ||
    (g.shortFormattedAddress || g.formattedAddress || "").split(/[ ,]/)[0] ||
    ""
  );
}

export function toPlace(g: GPlace, city: string): Place {
  const cat = catOf(g);
  return {
    id: "g:" + g.id,
    city,
    name: g.displayName?.text || "이름 없는 장소",
    kw: [],
    cat,
    area: areaOf(g),
    pref: PREF[cat],
    dur: DUR[cat],
    lat: g.location?.latitude ?? 0,
    lng: g.location?.longitude ?? 0,
    addr: g.shortFormattedAddress || g.formattedAddress,
    rating: g.rating,
    nrat: g.userRatingCount,
    photo: g.photos?.[0]?.name,
    gmap: g.googleMapsUri,
  };
}
