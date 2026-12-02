"use client";
import { days, lodgName, lodgSub, nightsN, range, recommendArea, stayLine, stays } from "@/lib/domain/engine";
import type { Trip } from "@/lib/domain/types";
import { curTrip, useApp } from "@/lib/store";
import { Back, Frame, Sec, Ttl } from "../ui";

/** 박마다 숙소 (뼈대 3단계 · 숙소 화면 공용) */
export function LodgingUI({ t }: { t: Trip }) {
  const lEdit = useApp((s) => s.lEdit);
  const lErr = useApp((s) => s.lErr);
  const A = useApp.getState();
  const n = nightsN(t),
    ds = days(t);
  if (!n) return <div className="empty">당일치기 여행이라 숙소가 없어요.</div>;
  const empty = t.lodg.slice(0, n).some((l) => !l),
    rec = recommendArea(t);
  const out: React.ReactNode[] = [];
  if (empty && rec)
    out.push(
      <div className="card fld rec" key="rec">
        <div className="lb">예약한 숙소가 없다면</div>
        <div>
          추천 지역 <b>{rec.area}</b>
        </div>
        <small>
          {rec.by} {rec.n}곳의 가운데에 가까운 곳이에요. 평균 이동 약 {rec.avg}분, 가장 먼 곳 {rec.max}분.
        </small>
        <button className="mini" style={{ marginTop: 8 }} onClick={A.lodgRec}>
          비어 있는 박을 {rec.area} 근처로 두기
        </button>
      </div>,
    );
  for (let k = 1; k <= n; k++) {
    const l = t.lodg[k - 1],
      same = k > 1 && !!t.lsame[k],
      ed = lEdit[k] || (!l && !same);
    out.push(
      <div className="card fld" key={k}>
        <div className="lb">
          {k}박 · {ds[k - 1].date} {ds[k - 1].dow} 밤
        </div>
        {k > 1 && (
          <label className="ck">
            <input type="checkbox" checked={same} onChange={(e) => A.setLsame(k, e.target.checked)} /> {k - 1}박과 같은 숙소
          </label>
        )}
        {same ? (
          <small>
            {lodgName(l)}
            {l ? " · " + lodgSub(l) : ""}
          </small>
        ) : !ed ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b>{lodgName(l)}</b>
              <small>
                {lodgSub(l)}
                {l?.rec ? " · 추천 지역" : ""}
              </small>
            </div>
            <button className="mini" onClick={() => A.setLEdit(k)}>
              변경
            </button>
          </div>
        ) : (
          <form
            className="form"
            style={{ gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              A.lodgSave(k, String(f.get("n")).trim(), String(f.get("a")).trim());
            }}
          >
            <input type="text" name="n" defaultValue={l?.name || ""} placeholder="숙소 이름 (선택)" aria-label={`${k}박 숙소 이름`} />
            <input type="text" name="a" defaultValue={l?.addr || ""} placeholder="주소 (예: 오사카 난바 3-1, 교토역 앞)" aria-label={`${k}박 숙소 주소`} />
            {lErr[k] && (
              <p className="err" style={{ margin: 0 }}>
                {lErr[k]}
              </p>
            )}
            <button className="btn" type="submit">
              저장
            </button>
          </form>
        )}
      </div>,
    );
  }
  return <>{out}</>;
}

export function LodgingScreen() {
  const t = useApp(curTrip)!;
  const rEdit = useApp((s) => s.rEdit);
  const A = useApp.getState();
  const ss = stays(t).filter((st) => st.l && st.l.name);
  return (
    <Frame head={<><Back /><Ttl title="숙소 · 예약" sub={`${t.city} · ${range(t)}`} /></>}>
      <Sec first n={`${nightsN(t)}박`}>
        박마다 숙소
      </Sec>
      <LodgingUI t={t} />
      {ss.length ? (
        <>
          <Sec>예약 정보</Sec>
          {ss.map((st) => {
            const r = t.lres[st.k],
              ed = rEdit[st.k] || !r;
            return (
              <div className="card fld" key={st.k}>
                <div className="lb">{st.l!.name}</div>
                <small style={{ margin: "0 0 8px" }}>{stayLine(t, st)}</small>
                {ed ? (
                  <form
                    className="form"
                    style={{ gap: 8 }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      A.resSave(st.k, String(f.get("ci")), String(f.get("co")), String(f.get("no")));
                    }}
                  >
                    <div className="two">
                      <label>
                        체크인
                        <input type="time" name="ci" defaultValue={r?.ci || "15:00"} />
                      </label>
                      <label>
                        체크아웃
                        <input type="time" name="co" defaultValue={r?.co || "11:00"} />
                      </label>
                    </div>
                    <input type="text" name="no" defaultValue={r?.no || ""} placeholder="예약 번호 (선택)" aria-label="예약 번호" />
                    <button className="btn" type="submit">
                      저장
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="kv">
                      <span>체크인</span>
                      <span>{r.ci || "-"}</span>
                    </div>
                    <div className="kv">
                      <span>체크아웃</span>
                      <span>{r.co || "-"}</span>
                    </div>
                    <div className="kv">
                      <span>예약 번호</span>
                      <span style={{ fontFamily: "var(--f-mono)" }}>{r.no || "-"}</span>
                    </div>
                    <button className="mini" style={{ marginTop: 6 }} onClick={() => A.setREdit(st.k)}>
                      변경
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </>
      ) : (
        <p className="hint">숙소 이름을 넣으면 체크인 시각과 예약 번호도 적어 둘 수 있어요.</p>
      )}
    </Frame>
  );
}
