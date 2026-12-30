/**
 * 브라우저 → 우리 서버(/api/…) 호출. 키가 없거나 실패하면 null을 돌려
 * 화면이 시연용 더미 데이터로 이어서 동작하게 한다.
 */
import type { Place } from "@/lib/domain/types";

async function get<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(path);
    if (r.status === 503 || r.status >= 500) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

/** null = 구글 검색을 쓸 수 없음 (더미로 대체) · [] = 검색했지만 결과 없음 */
export async function searchPlaces(q: string, city: string): Promise<Place[] | null> {
  const j = await get<{ places?: Place[] }>(`/api/places/search?q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}`);
  return j?.places ?? null;
}

export type Geo = { lat: number; lng: number; area: string; addr: string };
/** undefined = 구글을 쓸 수 없음 · null = 못 찾음 */
export async function geocodeAddr(q: string, near?: [number, number]): Promise<Geo | null | undefined> {
  const r = await fetch(`/api/geocode?q=${encodeURIComponent(q)}${near ? `&near=${near[0]},${near[1]}` : ""}`).catch(() => null);
  if (!r || r.status === 503 || r.status >= 500) return undefined;
  if (!r.ok) return null;
  return (await r.json()) as Geo;
}

export const photoSrc = (name: string, w = 640) => `/api/places/photo?n=${encodeURIComponent(name)}&w=${w}`;
export const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || "";
