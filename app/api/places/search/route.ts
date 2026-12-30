import { NextResponse } from "next/server";
import { CITY_C } from "@/lib/domain/data";
import { searchText, serverKey, toPlace } from "@/lib/google/places";

/** GET /api/places/search?q=라멘&city=오사카 → { places: Place[] } */
export async function GET(req: Request) {
  if (!serverKey()) return NextResponse.json({ error: "no_key" }, { status: 503 });
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") || "").trim().slice(0, 100);
  const city = (u.searchParams.get("city") || "").trim().slice(0, 30);
  if (!q) return NextResponse.json({ places: [] });
  const c = CITY_C[city];
  try {
    // 도시 이름이 검색어에 없으면 붙여서 다른 나라의 같은 이름 가게가 섞이지 않게 한다
    const text = city && !q.includes(city) ? `${q} ${city}` : q;
    const res = await searchText(text, c ? { lat: c[0], lng: c[1] } : null);
    return NextResponse.json({ places: res.filter((g) => g.location).map((g) => toPlace(g, city)) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }
}
