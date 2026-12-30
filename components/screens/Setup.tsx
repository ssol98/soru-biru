"use client";
import { B, BLOCKS, CAT, PM } from "@/lib/domain/data";
import { blocked, days, mainsOf, P, range } from "@/lib/domain/engine";
import type { Trip } from "@/lib/domain/types";
import { curTrip, useApp } from "@/lib/store";
import { Frame, Ttl } from "../ui";
import { LodgingUI } from "./Lodging";
import { FlightField } from "./Out";

/** 하루 메인 여행지 (뼈대 2단계 · 메인 편집 공용) */
export function MainDayUI({ t, d }: { t: Trip; d: number }) {
  const mpend = useApp((s) => s.mpend);
  const mErr = useApp((s) => s.mErr[d]);
  const busy = useApp((s) => s.busy);
  const A = useApp.getState();
  const ms = mainsOf(t, d),
    x = days(t)[d - 1];
  const pend = mpend && mpend.d === d ? mpend : null;
  const val = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value || "";
  return (
    <div className="card fld">
      <div className="lb">
        {d}일차 · {x.date} {x.dow} <span style={{ fontWeight: 500 }}>· 최대 2곳</span>
      </div>
      {ms.map((m) => (
        <div className="mitem" key={m.uid}>
          <span className="star">★</span>
          <div className="nm">
            <b>{P(m).name}</b>
            <small>
              {B(m.block!).n}
              {m.time ? ` · ${m.time}${m.tend ? "–" + m.tend : ""}` : ""} · {P(m).area}
            </small>
          </div>
          <button className="x" onClick={() => A.mainRm(m.uid)}>
            빼기
          </button>
        </div>
      ))}
      {pend ? (
        <div className="mpend">
          <b>{PM[pend.pid].name}</b>{" "}
          <small>
            {CAT[PM[pend.pid].cat]} · {PM[pend.pid].area} · 머무는 시간 {PM[pend.pid].dur}분
          </small>
          <div className="chips" role="radiogroup" aria-label="시간대" style={{ marginTop: 8 }}>
            {BLOCKS.map((b) => (
              <button key={b.k} role="radio" aria-checked={pend.b === b.k} disabled={blocked(t, d, b.k)} onClick={() => A.mainBlock(b.k, val("m-s"), val("m-e"))}>
                {b.n}
              </button>
            ))}
          </div>
          <div className="tedit" style={{ marginTop: 8 }}>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>시각 (선택)</span>
            <input type="time" id="m-s" step={600} defaultValue={pend.s || ""} aria-label="시작 시각" />
            <span>~</span>
            <input type="time" id="m-e" step={600} defaultValue={pend.e || ""} aria-label="끝 시각" />
          </div>
          {mErr && <p className="err">{mErr}</p>}
          <div className="btns" style={{ marginTop: 10 }}>
            <button className="btn line" onClick={A.mainCancel}>
              취소
            </button>
            <button className="btn" onClick={() => A.mainAdd(d, val("m-s"), val("m-e"))}>
              메인으로 정하기
            </button>
          </div>
        </div>
      ) : ms.length < 2 ? (
        <>
          <form
            className="addbox"
            style={{ marginTop: ms.length ? 8 : 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              A.mainFind(d, String(new FormData(e.currentTarget).get("q")));
            }}
          >
            <input name="q" type="text" autoComplete="off" placeholder="꼭 갈 곳 (예: 유니버설, 오사카성)" aria-label={`${d}일차 메인 여행지`} />
            <button type="submit" disabled={busy}>{busy ? "찾는 중" : "찾기"}</button>
          </form>
          {mErr && <p className="err">{mErr}</p>}
        </>
      ) : null}
    </div>
  );
}

const STEPS = ["항공편", "메인 여행지", "숙소"];

export function SetupScreen({ step }: { step: number }) {
  const t = useApp(curTrip)!;
  const A = useApp.getState();
  return (
    <Frame
      id={"setup" + step}
      head={
        <>
          {step > 1 && (
            <button className="back" onClick={() => A.setupStep(-1)} aria-label="이전 단계">
              ‹
            </button>
          )}
          <Ttl title="여행 뼈대 만들기" sub={`${t.city} · ${range(t)}`} />
        </>
      }
    >
      <div className="steps">
        {STEPS.map((n, i) => (
          <span key={n} className={i + 1 === step ? "on" : i + 1 < step ? "done" : ""}>
            {i + 1} {n}
          </span>
        ))}
      </div>
      {step === 1 && (
        <>
          <h2 className="h2">비행기 편명을 알려 주세요</h2>
          <p className="sub">도착·출발 시간에 맞춰 1일차와 마지막 날 일정이 정해져요.</p>
          <FlightField t={t} dir="out" lab="가는 편" />
          <FlightField t={t} dir="ret" lab="오는 편" />
        </>
      )}
      {step === 2 && (
        <>
          <h2 className="h2">날마다 꼭 갈 곳이 있나요?</h2>
          <p className="sub">메인 여행지를 정하면 담은 곳을 그 근처로 짜 드려요. 하루 최대 2곳.</p>
          {days(t).map((x) => (
            <MainDayUI key={x.d} t={t} d={x.d} />
          ))}
        </>
      )}
      {step === 3 && (
        <>
          <h2 className="h2">어디서 묵어요?</h2>
          <p className="sub">예약한 숙소가 있으면 넣어 주세요. 없으면 메인 여행지를 보고 지역을 추천해 드려요.</p>
          <LodgingUI t={t} />
        </>
      )}
      <div className="cta">
        <div className="btns" style={{ marginTop: 0 }}>
          <button className="btn line" onClick={() => A.setupStep(1, true)}>
            {step < 3 ? "건너뛰기" : "나중에 정하기"}
          </button>
          <button className="btn" onClick={() => A.setupStep(1)}>
            {step < 3 ? "다음" : "완료하고 담기로"}
          </button>
        </div>
      </div>
    </Frame>
  );
}
