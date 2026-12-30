"use client";
/** 구글 지도(Maps JavaScript API)로 그리는 하루 동선. 키가 없거나 불러오지 못하면 fallback을 그린다. */
import { useEffect, useRef, useState } from "react";
import { MAPS_KEY } from "@/lib/google/client";

export type Pin = { lat: number; lng: number; label: string; color?: string; base?: boolean; title: string };

let loading: Promise<void> | null = null;
let failed = false;
function loadMaps(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject();
  if (typeof (window as { google?: { maps?: { importLibrary?: unknown } } }).google?.maps?.importLibrary === "function") return Promise.resolve();
  if (!loading)
    loading = new Promise((res, rej) => {
      const w = window as unknown as Record<string, unknown>;
      w.__sbMapsReady = () => res();
      // 키가 잘못됐거나 허용 도메인이 아닐 때 구글이 부르는 함수
      w.gm_authFailure = () => {
        failed = true;
        window.dispatchEvent(new Event("sb-maps-fail"));
      };
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&v=weekly&loading=async&language=ko&region=KR&callback=__sbMapsReady`;
      s.async = true;
      s.onerror = () => {
        loading = null;
        rej(new Error("maps load"));
      };
      document.head.appendChild(s);
    });
  return loading;
}

export function GRouteMap({ pins, label, fallback }: { pins: Pin[]; label: string; fallback: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const [bad, setBad] = useState(!MAPS_KEY || failed);
  const sig = JSON.stringify(pins);

  useEffect(() => {
    const onFail = () => setBad(true);
    window.addEventListener("sb-maps-fail", onFail);
    return () => window.removeEventListener("sb-maps-fail", onFail);
  }, []);

  useEffect(() => {
    if (bad || !el.current) return;
    let alive = true;
    const cleanup: (() => void)[] = [];
    (async () => {
      try {
        await loadMaps();
        const { Map, Polyline } = (await google.maps.importLibrary("maps")) as google.maps.MapsLibrary;
        const { AdvancedMarkerElement } = (await google.maps.importLibrary("marker")) as google.maps.MarkerLibrary;
        const { LatLngBounds } = (await google.maps.importLibrary("core")) as google.maps.CoreLibrary;
        if (!alive || !el.current) return;
        const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        const map = new Map(el.current, {
          mapId: "DEMO_MAP_ID",
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "cooperative",
          clickableIcons: false,
          colorScheme: dark ? google.maps.ColorScheme.DARK : google.maps.ColorScheme.LIGHT,
        });
        const b = new LatLngBounds();
        const seen = new Set<string>();
        pins.forEach((p) => {
          b.extend(p);
          const key = `${p.lat.toFixed(4)},${p.lng.toFixed(4)},${p.base}`;
          if (p.base && seen.has(key)) return;
          seen.add(key);
          const dot = document.createElement("div");
          dot.className = "gpin" + (p.base ? " base" : "");
          dot.textContent = p.label;
          if (p.color) dot.style.background = p.color;
          const m = new AdvancedMarkerElement({ map, position: p, content: dot, title: p.title });
          cleanup.push(() => (m.map = null));
        });
        const line = new Polyline({
          map,
          path: pins,
          strokeOpacity: 0,
          icons: [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 0.7, strokeColor: dark ? "#C9D1DC" : "#4B5563", scale: 2 }, offset: "0", repeat: "10px" }],
        });
        cleanup.push(() => line.setMap(null));
        if (pins.length > 1) map.fitBounds(b, 28);
        else {
          map.setCenter(pins[0]);
          map.setZoom(15);
        }
      } catch {
        if (alive) setBad(true);
      }
    })();
    return () => {
      alive = false;
      cleanup.forEach((f) => f());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, bad]);

  if (bad) return <>{fallback}</>;
  return <div ref={el} className="gmap" role="img" aria-label={label} />;
}

export const hasMaps = () => !!MAPS_KEY && !failed;
