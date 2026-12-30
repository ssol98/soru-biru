import { NextResponse } from "next/server";
import { areaOf, searchText, serverKey } from "@/lib/google/places";

/** GET /api/geocode?q=주소&near=lat,lng → { lat, lng, area, addr } (Places 텍스트 검색으로 주소·건물 이름 모두 처리) */
export async function GET(req: Request) {
  if (!serverKey()) return NextResponse.json({ error: "no_key" }, { status: 503 });
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") || "").trim().slice(0, 150);
  const [la, ln] = (u.searchParams.get("near") || "").split(",").map(Number);
  if (!q) return NextResponse.json({ error: "empty" }, { status: 400 });
  try {
    const [g] = await searchText(q, la && ln ? { lat: la, lng: ln } : null, 1);
    if (!g?.location) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ lat: g.location.latitude, lng: g.location.longitude, area: areaOf(g), addr: g.formattedAddress || q });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }
}
