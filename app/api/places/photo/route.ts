import { NextResponse } from "next/server";
import { photoUri, serverKey } from "@/lib/google/places";

/** GET /api/places/photo?n=places/…/photos/…&w=640 → 사진으로 리다이렉트 (키는 노출하지 않음) */
export async function GET(req: Request) {
  if (!serverKey()) return new NextResponse(null, { status: 503 });
  const u = new URL(req.url);
  const n = u.searchParams.get("n") || "";
  const w = Math.min(1600, Math.max(100, +(u.searchParams.get("w") || 640) || 640));
  if (!/^places\/[\w-]+\/photos\/[\w-]+$/.test(n)) return new NextResponse(null, { status: 400 });
  try {
    const res = NextResponse.redirect(await photoUri(n, w), 302);
    res.headers.set("Cache-Control", "public, max-age=86400");
    return res;
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
