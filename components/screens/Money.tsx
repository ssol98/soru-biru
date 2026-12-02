"use client";
import { CURN, ECAT, FX, PM } from "@/lib/domain/data";
import { budgetOf, curOf, dayExp, days, estimate, fmt, preSum, range, spentSum, sumKRW, todayIdx, toKRW, won } from "@/lib/domain/engine";
import { curTrip, useApp } from "@/lib/store";
import { Back, Frame, Sec, Ttl } from "../ui";

export function MoneyScreen() {
  const t = useApp(curTrip)!;
  const bEdit = useApp((s) => s.bEdit);
  const A = useApp.getState();
  const c = curOf(t),
    bg = budgetOf(t),
    sp = spentSum(t),
    pr = preSum(t),
    left = bg.v - sp,
    es = estimate(t);
  const byCat = ECAT.map((k) => ({ k, v: sumKRW(t.exp.filter((e) => e.cat === k)) })).filter((x) => x.v > 0),
    mx = Math.max(1, ...byCat.map((x) => x.v));
  const grp = [{ k: "pre", n: "여행 전 · 미리 낸 돈", l: t.exp.filter((e) => e.pre) }]
    .concat(days(t).map((x) => ({ k: String(x.d), n: `${x.d}일차`, l: dayExp(t, x.d) })))
    .filter((g) => g.l.length);
  const erow = (n: string, a: number) => (
    <div className="erow" style={{ padding: "4px 0", border: 0 }}>
      <span className="nm">{n}</span>
      <span className="am">
        {fmt(a, c)}
        <small>{won(toKRW(a, c))}</small>
      </span>
    </div>
  );
  return (
    <Frame head={<><Back /><Ttl title="경비" sub={`${t.city} · ${range(t)} · 혼자 관리`} /></>}>
      <div className="card fld msum">
        <div className="lb">예산{bg.auto ? " · 앱 추정" : " · 직접 정함"}</div>
        <div className="big">{won(bg.v)}</div>
        <div className="bar">
          <i className={sp > bg.v ? "over" : ""} style={{ width: `${Math.min(100, bg.v ? (sp / bg.v) * 100 : 0)}%` }} />
        </div>
        <div className="mrow">
          <span>
            쓴 돈 <b>{won(sp)}</b>
          </span>
          <span>
            {left >= 0 ? "남은 돈" : "넘은 돈"} <b className={left < 0 ? "neg" : ""}>{won(Math.abs(left))}</b>
          </span>
        </div>
        <small>
          미리 낸 돈 {won(pr)} · 현지에서 {won(sp - pr)}
        </small>
        {bEdit ? (
          <form
            className="tedit"
            style={{ marginTop: 10 }}
            onSubmit={(e) => {
              e.preventDefault();
              const inp = e.currentTarget.elements.namedItem("bg") as HTMLInputElement;
              const v = Math.round(+inp.value);
              if (!(v > 0)) {
                inp.style.borderColor = "var(--bad)";
                return;
              }
              A.budgetSave(v);
            }}
          >
            <span style={{ fontSize: 13 }}>₩</span>
            <input type="number" name="bg" min={0} step={10000} defaultValue={bg.v} aria-label="예산(원)" style={{ width: 140 }} autoFocus />
            <button className="mini" type="submit">
              저장
            </button>
            <button className="mini" type="button" onClick={() => A.setBEdit(false)}>
              취소
            </button>
          </form>
        ) : (
          <div className="btns" style={{ marginTop: 10, justifyContent: "flex-start" }}>
            <button className="mini" onClick={() => A.setBEdit(true)}>
              예산 직접 정하기
            </button>
            {!bg.auto && (
              <button className="mini" onClick={A.budgetAuto}>
                앱 추정으로 되돌리기
              </button>
            )}
          </div>
        )}
      </div>
      <div className="card fld">
        <div className="lb">앱 추정 근거</div>
        <div className="erow" style={{ padding: "4px 0", border: 0 }}>
          <span className="nm">미리 낸 돈 (항공·숙소 등)</span>
          <span className="am">{won(pr)}</span>
        </div>
        {erow(`일정 장소 ${es.n}곳 입장료·식비`, es.places)}
        {erow("일정 사이 이동 교통비", es.trans)}
        <small>
          장소 가격은 장소 데이터의 평균값, 교통비는 이동 거리로 계산해요. 일정이 바뀌면 추정도 바뀌어요. 환율 1{CURN[c]} = {FX[c]}원 (시연용 고정값)
        </small>
      </div>
      <button className="btn tag" onClick={() => A.exNew(String(todayIdx(t) || "pre"))}>
        + 지출 기록
      </button>
      <Sec>일차별</Sec>
      <div className="card">
        {[{ k: "pre", n: "여행 전 · 미리 낸 돈", v: pr }, ...days(t).map((x) => ({ k: String(x.d), n: `${x.d}일차 · ${x.date} ${x.dow}`, v: sumKRW(dayExp(t, x.d)) }))].map((r) => (
          <div className="erow" key={r.k}>
            <span className="nm">{r.n}</span>
            <span className="am">{won(r.v)}</span>
          </div>
        ))}
      </div>
      {byCat.length > 0 && (
        <>
          <Sec>분류별</Sec>
          <div className="card fld">
            {byCat.map((x) => (
              <div className="cbar" key={x.k}>
                <span>{x.k}</span>
                <span className="tr">
                  <i style={{ width: `${(x.v / mx) * 100}%` }} />
                </span>
                <b>{won(x.v)}</b>
              </div>
            ))}
          </div>
        </>
      )}
      <Sec n={`${t.exp.length}건`}>지출 목록</Sec>
      {!t.exp.length ? (
        <div className="empty">아직 기록이 없어요. 쓸 때마다 금액만 넣으면 돼요.</div>
      ) : (
        grp.map((g) => (
          <div key={g.k}>
            <div className="lb" style={{ margin: "10px 2px 4px", fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>
              {g.n}
            </div>
            <div className="card">
              {g.l.map((e) => (
                <div className="erow" key={e.id}>
                  <span className="echip">{e.cat}</span>
                  <span className="nm">
                    {e.memo || (e.pid ? PM[e.pid].name : e.cat)}
                    <small style={{ display: "block", color: "var(--muted)", fontSize: 11 }}>
                      {e.pay === "card" ? "카드" : "현금"}
                      {e.pid && e.memo ? " · " + PM[e.pid].name : ""}
                    </small>
                  </span>
                  <span className="am">
                    {fmt(e.amt, e.cur)}
                    {e.cur !== "KRW" && <small>{won(toKRW(e.amt, e.cur))}</small>}
                  </span>
                  <button className="x" aria-label="삭제" onClick={() => A.exDel(e.id)}>
                    삭제
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </Frame>
  );
}
