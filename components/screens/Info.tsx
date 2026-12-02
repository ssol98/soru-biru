"use client";
import { AP, CURN, FX, LOCAL, MODEN } from "@/lib/domain/data";
import { budgetOf, curOf, days, gaps, hhmm, lodgName, outbound, passOk, spentSum, stayLine, stays, won } from "@/lib/domain/engine";
import type { Gap, Trip } from "@/lib/domain/types";
import { curTrip, useApp } from "@/lib/store";
import { Ic } from "../icons";
import { Frame, NoTrip, Sec, TripHead } from "../ui";

export function GapList({ g }: { g: Gap[] }) {
  const { gapFill, dismiss } = useApp.getState();
  return (
    <div className="card">
      {g.map((x) => (
        <div className="gap" key={x.id}>
          <div>
            {x.t}
            <small>{x.s}</small>
          </div>
          <button className="mini" onClick={() => gapFill(x.id)}>
            {x.a}
          </button>
          {x.x && (
            <button className="x" onClick={() => dismiss(x.id)}>
              {x.x}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function InfoScreen() {
  const t = useApp(curTrip);
  if (!t) return <NoTrip what="여행 정보" />;
  return <Info t={t} />;
}

function Info({ t }: { t: Trip }) {
  const places = useApp((s) => s.places);
  const me = useApp((s) => s.me);
  const A = useApp.getState();
  const g = gaps(t),
    bg = budgetOf(t),
    sp = spentSum(t),
    ob = outbound(t, places),
    L = LOCAL[t.city],
    c = curOf(t),
    ds = days(t);
  const pk = t.pack,
    dn = pk.filter((x) => x.done).length,
    left = pk.filter((x) => !x.done);
  const ss = stays(t);
  const obOk = ob && "m" in ob && ob.o ? ob : null;

  return (
    <Frame head={<TripHead t={t} />}>
      {g.length > 0 && (
        <>
          <Sec first n={`${g.length}개`}>
            확인할 것
          </Sec>
          <GapList g={g} />
          {!t.organized && <p className="hint">일정을 정리하면 비어 있는 시간대와 끼니도 찾아 드려요.</p>}
        </>
      )}
      <Sec first={!g.length}>탑승권</Sec>
      {t.out ? (
        <button className="card bpass" onClick={() => A.push({ v: "out" })}>
          <div className="bp-top">
            <span>가는 편 · {t.out.no}</span>
            <span>
              {ds[0].date} {ds[0].dow}
            </span>
          </div>
          <div className="bp-row">
            <div>
              <b>{t.out.from}</b>
              <small>
                {AP[t.out.from]}
                {t.out.ft ? " " + t.out.ft : ""} · {t.out.dep}
              </small>
            </div>
            <div className="bp-line">
              <Ic k="plane" />
            </div>
            <div style={{ textAlign: "right" }}>
              <b>{t.out.to}</b>
              <small>
                {AP[t.out.to]} · {t.out.arr}
              </small>
            </div>
          </div>
          <div className="bp-perf" />
          <div className="bp-foot">
            {obOk ? (
              <>
                {obOk.o!.name}에서 <b>{hhmm(obOk.lv!)}</b> 출발 · {MODEN[t.mode]} {obOk.m}분 · 공항 <b>{hhmm(obOk.ap!)}</b> 도착
              </>
            ) : (
              "출발지를 고르면 집에서 나갈 시각을 계산해요"
            )}
          </div>
          {t.ret && (
            <div className="bp-ret">
              <span>오는 편 {t.ret.no}</span>
              <span>
                {t.ret.from} {t.ret.dep} → {t.ret.to} {t.ret.arr}
              </span>
            </div>
          )}
        </button>
      ) : (
        <button className="card icard" onClick={() => A.push({ v: "out" })}>
          <div className="ih">
            항공편 <span className="chev">›</span>
          </div>
          <div className="iv">
            편명을 넣으면 탑승권처럼 정리돼요<small>공항·터미널·시각과 집에서 나갈 시각까지</small>
          </div>
        </button>
      )}
      <div className="tiles">
        <button className="card tile2" onClick={A.openMoney}>
          <span className="lb2">경비 ›</span>
          <span className="big2">{won(sp)}</span>
          <div className="bar">
            <i className={sp > bg.v ? "over" : ""} style={{ width: `${Math.min(100, bg.v ? (sp / bg.v) * 100 : 0)}%` }} />
          </div>
          <small>
            예산 {won(bg.v)}
            {bg.auto ? " · 앱 추정" : ""}
          </small>
        </button>
        <button className="card tile2" onClick={() => document.getElementById("packsec")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          <span className="lb2">준비물 ›</span>
          <span className="big2">
            {dn}/{pk.length}
          </span>
          <div className="bar">
            <i style={{ width: `${pk.length ? (dn / pk.length) * 100 : 0}%` }} />
          </div>
          <small>{left.length ? `남은 것 ${left[0].n.split(" ")[0]}${left.length > 1 ? ` 외 ${left.length - 1}개` : ""}` : "다 챙겼어요"}</small>
        </button>
      </div>
      <Sec>숙소</Sec>
      {ss.length ? (
        ss.map((st) => {
          const r = t.lres[st.k];
          return (
            <button className="card hotel" key={st.k} onClick={() => A.push({ v: "lodging" })}>
              <span className="hic">
                <Ic k="bed" />
              </span>
              <span className="nm">
                <b>{lodgName(st.l)}</b>
                <small>{stayLine(t, st)}</small>
                {r && (
                  <small>
                    체크인 {r.ci || "-"}
                    {r.no ? " · 예약 " + r.no : ""}
                  </small>
                )}
              </span>
              <span className="chev">›</span>
            </button>
          );
        })
      ) : (
        <div className="empty">당일치기라 숙소가 없어요.</div>
      )}
      <Sec n={`${t.city} · 시연용 고정값`}>현지 정보</Sec>
      <div className="lgrid">
        <div>
          <b>환율</b>100{CURN[c]} ≈ {won(FX[c] * 100)}
        </div>
        <div>
          <b>시차</b>
          {L?.tz || "-"}
        </div>
        <div>
          <b>전압 · 플러그</b>
          {L?.volt || "-"}
        </div>
        <div>
          <b>날씨</b>
          {L?.wx || "-"}
        </div>
        <div className="w2">
          <b>긴급 연락</b>
          {L?.sos || "-"} · 외교부 영사콜센터 +82-2-3210-0404
        </div>
      </div>
      <Sec id="packsec" n={`${dn}/${pk.length}`}>
        준비물
      </Sec>
      <div className="card">
        {pk.length ? (
          pk.map((x) => (
            <label className={`ckrow ${x.done ? "done" : ""}`} key={x.id}>
              <input type="checkbox" checked={x.done} onChange={(e) => A.packToggle(x.id, e.target.checked)} />
              <span className="nm">
                <span>{x.n}</span>
                {x.id === 1 && me.passport && (
                  <small>
                    내 정보 · 여권 만료 {me.passport}
                    {passOk(t, me) ? " · 여행 후 6개월 넘게 남아요" : " · 6개월 안에 만료돼요, 확인 필요"}
                  </small>
                )}
              </span>
              <button
                type="button"
                className="x"
                onClick={(e) => {
                  e.preventDefault();
                  A.packDel(x.id);
                }}
              >
                빼기
              </button>
            </label>
          ))
        ) : (
          <div className="empty" style={{ border: 0 }}>
            준비물이 없어요.
          </div>
        )}
      </div>
      <form
        className="addbox"
        style={{ marginTop: 8 }}
        onSubmit={(e) => {
          e.preventDefault();
          const inp = e.currentTarget.elements.namedItem("pk") as HTMLInputElement;
          A.packAdd(inp.value);
          inp.value = "";
        }}
      >
        <input name="pk" type="text" autoComplete="off" placeholder="준비물 추가 (예: 우산, 동전지갑)" aria-label="준비물 추가" />
        <button type="submit">추가</button>
      </form>
    </Frame>
  );
}
