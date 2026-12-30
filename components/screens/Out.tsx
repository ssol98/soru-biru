"use client";
import { useState } from "react";
import { AP, MODES } from "@/lib/domain/data";
import { hhmm, originOf, outbound, range, routeMin } from "@/lib/domain/engine";
import { MODEN } from "@/lib/domain/data";
import type { Trip } from "@/lib/domain/types";
import { curTrip, useApp } from "@/lib/store";
import { Back, Frame, Sec, Ttl } from "../ui";

/** 편명 조회 칸 (뼈대 1단계 · 가는 길 공용) */
export function FlightField({ t, dir, lab }: { t: Trip; dir: "out" | "ret"; lab: string }) {
  const fEdit = useApp((s) => s.fEdit[dir]);
  const fErr = useApp((s) => s.fErr[dir]);
  const A = useApp.getState();
  const f = t[dir];
  const view = f && !fEdit;
  return (
    <div className="card fld">
      <div className="lb">{lab}</div>
      {view ? (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b style={{ fontFamily: "var(--f-mono)" }}>{f.no}</b>
            <div style={{ fontSize: 13 }}>
              {AP[f.from]}
              {f.ft ? " " + f.ft : ""} {f.dep} → {AP[f.to]} {f.arr}
            </div>
          </div>
          <button className="mini" onClick={() => A.setFEdit(dir, true)}>
            변경
          </button>
        </div>
      ) : (
        <>
          <form
            className="tedit"
            onSubmit={(e) => {
              e.preventDefault();
              A.flightSave(dir, String(new FormData(e.currentTarget).get("no")));
            }}
          >
            <input
              type="text"
              name="no"
              placeholder={`예: ${dir === "out" ? "KE723" : "KE724"}`}
              defaultValue={f ? f.no : ""}
              aria-label={`${lab} 편명`}
              autoComplete="off"
              autoFocus={!!fEdit}
              style={{ textTransform: "uppercase", width: 130 }}
            />
            <button className="mini" type="submit">
              조회
            </button>
            {f && (
              <button className="mini" type="button" onClick={() => A.setFEdit(dir, false)}>
                취소
              </button>
            )}
          </form>
          {fErr ? <p className="err">{fErr}</p> : <small>편명을 넣으면 공항·터미널·시각을 자동으로 채워요</small>}
        </>
      )}
    </div>
  );
}

function NewOrigin() {
  const A = useApp.getState();
  const [err, setErr] = useState("");
  return (
    <form
      className="form"
      style={{ marginTop: 10, gap: 8 }}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        A.originSave(String(f.get("n")), String(f.get("a")), f.get("save") === "on").then((e) => setErr(e || ""));
      }}
    >
      <input type="text" name="n" placeholder="이름 (예: 본가)" aria-label="출발지 이름" autoFocus />
      <input type="text" name="a" placeholder="주소 (예: 경기 수원시 영통구)" aria-label="출발지 주소" />
      <label style={{ flexDirection: "row", alignItems: "center", gap: 6, fontWeight: 500 }}>
        <input type="checkbox" name="save" defaultChecked /> 내 장소에 저장
      </label>
      {err && (
        <p className="err" style={{ margin: 0 }}>
          {err}
        </p>
      )}
      <div className="btns" style={{ marginTop: 0 }}>
        <button type="button" className="btn line" onClick={() => A.setNewOrigin(false)}>
          취소
        </button>
        <button className="btn" type="submit">
          사용
        </button>
      </div>
    </form>
  );
}

export function OutScreen() {
  const t = useApp(curTrip)!;
  const places = useApp((s) => s.places);
  const newOrigin = useApp((s) => s.newOrigin);
  const A = useApp.getState();
  const ob = outbound(t, places),
    o = originOf(t, places);
  const ok = ob && "m" in ob && ob.o ? ob : null;
  return (
    <Frame head={<><Back /><Ttl title="가는 길 · 항공편" sub={`${t.city} · ${range(t)}`} /></>}>
      <FlightField t={t} dir="out" lab="가는 편" />
      <FlightField t={t} dir="ret" lab="오는 편" />
      <div className="card fld">
        <div className="lb">출발지</div>
        <div className="chips" role="radiogroup" aria-label="출발지">
          {places.map((p) => (
            <button key={p.id} role="radio" aria-checked={!t.originCustom && !!o && o.id === p.id} onClick={() => A.setOrigin(p.id)}>
              {p.name}
            </button>
          ))}
          {t.originCustom && (
            <button role="radio" aria-checked>
              {t.originCustom.name}
            </button>
          )}
          <button aria-pressed={newOrigin} onClick={() => A.setNewOrigin(!newOrigin)}>
            + 새로 입력
          </button>
        </div>
        {newOrigin && <NewOrigin />}
        <small>{o ? o.addr : "저장된 장소가 없어요. 새로 입력하거나 [마이]에서 추가해 주세요."}</small>
      </div>
      {t.out && o && ok ? (
        <>
          <div className="card fld">
            <div className="lb">
              이동 수단 · {AP[t.out.from]}
              {t.out.ft ? " " + t.out.ft : ""}까지
            </div>
            <div className="chips" role="radiogroup" aria-label="이동 수단">
              {MODES.map((m) => (
                <button key={m.k} role="radio" aria-checked={t.mode === m.k} onClick={() => A.setMode(m.k)}>
                  {m.n} {routeMin(o, t.out!.from, m.k)}분
                </button>
              ))}
            </div>
            <small>평소 교통 기준 예상 시간이에요.</small>
          </div>
          <Sec>이렇게 가면 돼요</Sec>
          <div className="card" style={{ padding: "4px 14px" }}>
            {[
              [hhmm(ok.lv!), `${o.name} 출발`, `${MODEN[t.mode]} ${ok.m}분`],
              [hhmm(ok.ap!), `${AP[t.out.from]}${t.out.ft ? " " + t.out.ft : ""} 도착`, "출발 2시간 전"],
              [t.out.dep, `${t.out.no} 출발`, ""],
              [t.out.arr, `${AP[t.out.to]} 도착`, "현지 시각"],
            ].map((r) => (
              <div className="tl" key={r[1]}>
                <b>{r[0]}</b>
                <span>
                  {r[1]}
                  {r[2] && <small>{r[2]}</small>}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="empty" style={{ marginTop: 8 }}>
          {t.out ? "출발지를 고르면" : "가는 편을 넣으면"} 집에서 나갈 시각을 거꾸로 계산해 드려요.
        </div>
      )}
    </Frame>
  );
}
