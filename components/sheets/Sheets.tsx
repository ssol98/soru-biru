"use client";
import { useState } from "react";
import { B, BI, CAT, CURN, ECAT, GRADS, PM, SYM } from "@/lib/domain/data";
import { curOf, days, P, status, todayIdx, tripSub } from "@/lib/domain/engine";
import type { Cur } from "@/lib/domain/types";
import { curTrip, useApp, type Sheet } from "@/lib/store";
import { tileBg } from "../screens/Memory";

function Layer({ children, center }: { children: React.ReactNode; center?: boolean }) {
  const close = useApp((s) => s.closeSheet);
  return (
    <div className={`ov ${center ? "center" : ""}`} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet" role="dialog" aria-modal="true">
        {!center && <div className="grab" />}
        {children}
      </div>
    </div>
  );
}

const Cancel = ({ label = "취소" }: { label?: string }) => {
  const close = useApp((s) => s.closeSheet);
  return (
    <button type="button" className="btn line" onClick={close}>
      {label}
    </button>
  );
};

export function Sheets() {
  const sheet = useApp((s) => s.sheet);
  if (!sheet) return null;
  switch (sheet.kind) {
    case "tripswitch":
      return <TripSwitch />;
    case "pick":
      return <Pick s={sheet} />;
    case "daypick":
      return <DayPick s={sheet} />;
    case "exp":
      return <ExpSheet s={sheet} />;
    case "mem":
      return <MemSheet s={sheet} />;
    case "reorg":
      return <Reorg />;
  }
}

function TripSwitch() {
  const trips = useApp((s) => s.trips);
  const cur = useApp((s) => s.cur);
  const A = useApp.getState();
  const act = trips.filter((t) => status(t) !== "ended").sort((a, b) => a.start.localeCompare(b.start));
  return (
    <Layer>
      <h3>어느 여행을 볼까요?</h3>
      {act.map((t) => (
        <button className="opt" key={t.id} onClick={() => A.openTrip(t.id)}>
          <span style={{ flex: 1 }}>
            <b>{t.city}</b>
            <small>{tripSub(t)}</small>
          </span>
          {t.id === cur && <span className="chip k">보는 중</span>}
        </button>
      ))}
      <button className="opt" onClick={A.newTrip}>
        <span>
          <b>+ 새 여행 만들기</b>
          <small>도시와 날짜부터 정해요</small>
        </span>
      </button>
      <p className="hint" style={{ marginTop: 10 }}>
        다녀온 여행은 [마이] › 내 여행 기록에서 볼 수 있어요.
      </p>
      <div className="btns">
        <Cancel label="닫기" />
      </div>
    </Layer>
  );
}

function Pick({ s }: { s: Extract<Sheet, { kind: "pick" }> }) {
  const t = useApp(curTrip)!;
  const A = useApp.getState();
  const [on, setOn] = useState<string[]>([]);
  const multi = s.mode === "multi";
  return (
    <Layer>
      <h3>{s.title}</h3>
      <p className="sub" style={{ margin: 0 }}>
        {s.sub}
      </p>
      {s.ids.map((id) => {
        const p = PM[id];
        const has = s.mode !== "main" && t.items.some((i) => i.pid === id && i.status !== "pass");
        const sel = on.includes(id);
        return (
          <button
            key={id}
            className="opt"
            disabled={has}
            aria-pressed={sel}
            style={sel ? { borderColor: "var(--ink)" } : undefined}
            onClick={() => {
              if (multi) setOn(sel ? on.filter((x) => x !== id) : [...on, id]);
              else if (s.mode === "main") A.startMain(s.d!, id);
              else A.addPlace(id);
            }}
          >
            <span style={{ flex: 1 }}>
              <b>{p.name}</b>
              <small>
                {p.addr ? p.addr : `${p.city} · ${p.area}`} · {CAT[p.cat]}
                {p.rating ? ` · ★${p.rating.toFixed(1)}` : ""}
                {has ? " · 이미 담음" : ""}
              </small>
            </span>
            {multi && !has && <span className="ck">{sel ? "●" : "○"}</span>}
          </button>
        );
      })}
      <div className="btns">
        <Cancel />
        {multi && (
          <button className="btn" disabled={!on.length} onClick={() => A.pickMulti(on)}>
            {on.length ? `${on.length}곳 담기` : "담기"}
          </button>
        )}
      </div>
    </Layer>
  );
}

function DayPick({ s }: { s: Extract<Sheet, { kind: "daypick" }> }) {
  const t = useApp(curTrip)!;
  const A = useApp.getState();
  const it = t.items.find((i) => i.uid === s.u)!;
  const p = P(it),
    td = todayIdx(t);
  return (
    <Layer>
      <h3>{s.mode === "move" ? "어느 날로 넘길까요?" : "어느 날에 다시 넣을까요?"}</h3>
      <p className="sub" style={{ margin: 0 }}>
        {p.name} · 잘 맞는 시간: {p.pref.map((k) => B(k).n).join("·")}
      </p>
      {days(t).map((x) => {
        const cur = s.mode === "move" && x.d === it.day,
          pst = !!td && x.d < (s.mode === "move" ? td + 1 : td);
        return (
          <button className="opt" key={x.d} disabled={cur || pst} onClick={() => A.dayPick(it.uid, x.d)}>
            <span>
              <b>
                {x.d}일차 · {x.date} {x.dow}
              </b>
              <small>{cur ? "지금 들어 있는 날" : pst ? "지나간 날" : "맞는 시간대 빈 자리에 넣어요"}</small>
            </span>
          </button>
        );
      })}
      <div className="btns">
        <Cancel />
      </div>
    </Layer>
  );
}

function ExpSheet({ s }: { s: Extract<Sheet, { kind: "exp" }> }) {
  const t = useApp(curTrip)!;
  const A = useApp.getState();
  const [err, setErr] = useState("");
  const c = curOf(t);
  const opts = t.items.filter((i) => i.status === "plan").sort((a, b) => a.day! - b.day! || BI[a.block!] - BI[b.block!]);
  const curs = [c, "KRW" as Cur].filter((x, i, a) => a.indexOf(x) === i);
  const Chips = ({ k, list, label }: { k: "cur" | "cat" | "pay"; list: [string, string][]; label: string }) => (
    <div className="chips" role="radiogroup" aria-label={label}>
      {list.map(([v, n]) => (
        <button type="button" key={v} role="radio" aria-checked={s[k] === v} onClick={() => A.exOpt(k, v)}>
          {n}
        </button>
      ))}
    </div>
  );
  return (
    <Layer>
      <h3>지출 기록</h3>
      <form
        className="form"
        style={{ gap: 10, marginTop: 8 }}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const a = parseFloat(String(f.get("amt")));
          if (!(a > 0)) return setErr("금액을 넣어 주세요.");
          A.exSave(a, String(f.get("day")), String(f.get("pid")), String(f.get("memo")));
        }}
      >
        <div className="amt">
          <input type="number" name="amt" inputMode="decimal" min={0} step="any" placeholder="금액" aria-label="금액" autoFocus />
          <Chips k="cur" label="통화" list={curs.map((k) => [k, `${SYM[k]} ${CURN[k]}`])} />
        </div>
        <div>
          <div className="lb">분류</div>
          <Chips k="cat" label="분류" list={ECAT.map((k) => [k, k])} />
        </div>
        <div>
          <div className="lb">결제</div>
          <Chips k="pay" label="결제" list={[["card", "카드"], ["cash", "현금"]]} />
        </div>
        <label>
          언제
          <select name="day" defaultValue={s.day}>
            <option value="pre">여행 전 · 미리 낸 돈</option>
            {days(t).map((x) => (
              <option key={x.d} value={String(x.d)}>
                {x.d}일차 · {x.date} {x.dow}
              </option>
            ))}
          </select>
        </label>
        <label>
          어디서 (선택)
          <select name="pid" defaultValue={s.pid}>
            <option value="">선택 안 함</option>
            {opts.map((i) => (
              <option key={i.uid} value={i.pid}>
                {i.day}일차 · {P(i).name}
              </option>
            ))}
          </select>
        </label>
        <input type="text" name="memo" placeholder="메모 (선택) · 예: 왕복 항공권, 교통카드 충전" aria-label="메모" />
        {err && (
          <p className="err" style={{ margin: 0 }}>
            {err}
          </p>
        )}
        <div className="btns" style={{ marginTop: 0 }}>
          <Cancel />
          <button className="btn" type="submit">
            기록
          </button>
        </div>
      </form>
    </Layer>
  );
}

/** 고른 사진을 긴 변 960px JPEG로 줄여 기기에 저장한다 (서버 업로드 없음 · 저장 공간 절약) */
function shrink(f: File): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 960 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = rej;
    img.src = url;
  });
}

function MemSheet({ s }: { s: Extract<Sheet, { kind: "mem" }> }) {
  const t = useApp(curTrip)!;
  const A = useApp.getState();
  const title = s.k === "p" ? P(t.items.find((i) => i.uid === s.id)!).name : `${s.id}일차 · 이날 한 줄`;
  return (
    <Layer>
      <h3>{title}</h3>
      <p className="sub" style={{ margin: "0 0 10px" }}>
        {s.k === "p" ? "이곳에서 찍은 사진과 한 줄을 남겨요" : "장소와 상관없는 순간도 남길 수 있어요"}
      </p>
      <div className="mgrid">
        {s.ph.map((p, i) => (
          <div className="tile" key={i} style={{ backgroundImage: tileBg(p) }}>
            <button type="button" aria-label="사진 빼기" onClick={() => A.memPhotoDel(i)}>
              ×
            </button>
          </div>
        ))}
        <label className="tile">
          + 사진
          <input
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const files = [...(e.target.files || [])];
              Promise.all(files.map(shrink)).then((urls) => A.memPhotoAdd(urls.map((url) => ({ url }))));
              e.target.value = "";
            }}
          />
        </label>
        <button type="button" className="tile" onClick={() => A.memPhotoAdd([{ g: GRADS[s.ph.length % GRADS.length] }])}>
          예시 사진 (데모)
        </button>
      </div>
      <form
        style={{ marginTop: 10 }}
        onSubmit={(e) => {
          e.preventDefault();
          A.memSave();
        }}
      >
        <textarea className="memta" value={s.memo} onChange={(e) => A.memMemo(e.target.value)} placeholder="한 줄 메모 (예: 줄 서서 먹은 보람 있었음)" aria-label="메모" />
        <div className="btns">
          <Cancel />
          <button className="btn" type="submit">
            저장
          </button>
        </div>
      </form>
    </Layer>
  );
}

function Reorg() {
  const A = useApp.getState();
  return (
    <Layer center>
      <h3>처음부터 다시 정리할까요?</h3>
      <p style={{ margin: "8px 0 0", color: "var(--muted)", fontSize: 13 }}>
        직접 바꾼 순서·시간·미루기가 모두 사라지고, 담은 곳 전체를 메인 여행지 주변으로 다시 배치해요. 메인 여행지와 못 간 곳은 그대로 둬요.
      </p>
      <div className="btns">
        <Cancel />
        <button className="btn" onClick={() => A.organize(true)}>
          다시 정리
        </button>
      </div>
    </Layer>
  );
}
