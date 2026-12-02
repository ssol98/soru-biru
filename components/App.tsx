"use client";
import { useEffect } from "react";
import { gaps, status } from "@/lib/domain/engine";
import { curTrip, useApp, type Tab } from "@/lib/store";
import { NavIcons } from "./icons";
import { PlanScreen } from "./screens/Plan";
import { InfoScreen } from "./screens/Info";
import { MemoryScreen } from "./screens/Memory";
import { MyScreen } from "./screens/My";
import { PlaceScreen } from "./screens/Place";
import { LodgingScreen } from "./screens/Lodging";
import { CollectScreen } from "./screens/Collect";
import { CreateScreen } from "./screens/Create";
import { ArchiveScreen } from "./screens/Archive";
import { OutScreen } from "./screens/Out";
import { SetupScreen } from "./screens/Setup";
import { MainEditScreen } from "./screens/MainEdit";
import { MoneyScreen } from "./screens/Money";
import { Sheets } from "./sheets/Sheets";

const TABS: { k: Tab; n: string }[] = [
  { k: "plan", n: "일정" },
  { k: "info", n: "여행 정보" },
  { k: "memory", n: "추억" },
  { k: "my", n: "마이" },
];

function Current() {
  const v = useApp((s) => s.stack[s.stack.length - 1]);
  const tab = useApp((s) => s.tab);
  if (v) {
    switch (v.v) {
      case "place":
        return <PlaceScreen u={v.u} />;
      case "lodging":
        return <LodgingScreen />;
      case "collect":
        return <CollectScreen />;
      case "create":
        return <CreateScreen />;
      case "archive":
        return <ArchiveScreen id={v.id} />;
      case "out":
        return <OutScreen />;
      case "setup":
        return <SetupScreen step={v.step} />;
      case "main":
        return <MainEditScreen d={v.d} />;
      case "money":
        return <MoneyScreen />;
    }
  }
  if (tab === "info") return <InfoScreen />;
  if (tab === "memory") return <MemoryScreen />;
  if (tab === "my") return <MyScreen />;
  return <PlanScreen />;
}

function ToastBar() {
  const toast = useApp((s) => s.toast);
  const drop = useApp((s) => s.dropToast);
  const undo = useApp((s) => s.undoToast);
  useEffect(() => {
    if (!toast) return;
    const h = setTimeout(drop, toast.undo ? 5000 : 2600);
    return () => clearTimeout(h);
  }, [toast, drop]);
  if (!toast) return null;
  return (
    <div className="toast" role="status" key={toast.id}>
      <span>{toast.msg}</span>
      {toast.undo && <button onClick={undo}>되돌리기</button>}
    </div>
  );
}

export default function App() {
  const hydrated = useApp((s) => s.hydrated);
  const tab = useApp((s) => s.tab);
  const hasStack = useApp((s) => s.stack.length > 0);
  const t = useApp(curTrip);
  useApp((s) => s.sim); // 시각이 바뀌면 다시 그림
  const setTab = useApp((s) => s.setTab);
  const openCollect = useApp((s) => s.openCollect);
  const closeSheet = useApp((s) => s.closeSheet);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && closeSheet();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [closeSheet]);

  if (!hydrated)
    return (
      <div className="screen">
        <div className="loading">소루비루</div>
      </div>
    );

  const showFab = !hasStack && tab === "plan" && !!t && status(t) !== "ended";
  const g = t ? gaps(t).length : 0;

  return (
    <div className="screen" id="screen">
      <Current />
      <nav className="nav" role="tablist" aria-label="메뉴">
        {TABS.map((x) => (
          <button key={x.k} role="tab" aria-selected={tab === x.k} aria-label={x.n} onClick={() => setTab(x.k)}>
            {NavIcons[x.k]}
            {x.n}
            {x.k === "info" && g > 0 && <span className="nbdg">{g}</span>}
          </button>
        ))}
      </nav>
      {showFab && (
        <button className="fab" onClick={openCollect}>
          + 담기
        </button>
      )}
      <Sheets />
      <ToastBar />
    </div>
  );
}
