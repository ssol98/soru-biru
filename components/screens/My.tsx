"use client";
import { MODEN, SIMS } from "@/lib/domain/data";
import { dday, memCount, range, spentSum, status, todayIdx, won, clockText, NOW } from "@/lib/domain/engine";
import type { UserMode } from "@/lib/domain/seed";
import { useApp } from "@/lib/store";
import { Frame, Sec, Ttl } from "../ui";

function TripsList() {
  const trips = useApp((s) => s.trips);
  const cur = useApp((s) => s.cur);
  const A = useApp.getState();
  const act = trips.filter((t) => status(t) !== "ended").sort((a, b) => a.start.localeCompare(b.start));
  const end = trips.filter((t) => status(t) === "ended").sort((a, b) => b.start.localeCompare(a.start));
  const lb = (txt: string, mt: number) => (
    <div className="lb" style={{ margin: `${mt}px 2px 6px`, fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>
      {txt}
    </div>
  );
  return (
    <>
      {lb(`다가오는 여행 ${act.length}`, 4)}
      {act.length ? (
        act.map((t) => (
          <button className="card trip" key={t.id} onClick={() => A.openTrip(t.id)}>
            <span className="cty">{t.city}</span>
            <span className="inf">
              <b>
                {range(t)} · {status(t) === "on" ? `여행 중 ${todayIdx(t)}일차` : `D-${dday(t)}`}
              </b>
              장소 {t.items.filter((i) => i.status !== "pass").length}곳{t.organized ? "" : " · 정리 전"}
            </span>
            {t.id === cur && <span className="chip k">보는 중</span>}
          </button>
        ))
      ) : (
        <div className="empty" style={{ marginBottom: 8 }}>
          다가오는 여행이 없어요.
        </div>
      )}
      {lb(`지난 여행 ${end.length}`, 10)}
      {end.length ? (
        end.map((t) => {
          const mc = memCount(t);
          return (
            <button className="card trip" key={t.id} onClick={() => A.push({ v: "archive", id: t.id })}>
              <span className="cty">{t.city}</span>
              <span className="inf">
                <b>{range(t)}</b>
                다녀온 곳 {t.items.filter((i) => i.status === "plan").length} · 경비 {won(spentSum(t))}
                {mc.ph || mc.memo ? ` · 사진 ${mc.ph} · 메모 ${mc.memo}` : ""}
              </span>
              <span className="chev">›</span>
            </button>
          );
        })
      ) : (
        <div className="empty">끝난 여행은 여기에 모여요.</div>
      )}
      <div style={{ marginTop: 10 }}>
        <button className="btn line" onClick={A.newTrip}>
          + 새 여행 만들기
        </button>
      </div>
    </>
  );
}

export function MyScreen() {
  const me = useApp((s) => s.me);
  const meEdit = useApp((s) => s.meEdit);
  const places = useApp((s) => s.places);
  const trips = useApp((s) => s.trips.length);
  const lastMode = useApp((s) => s.lastMode);
  const plErr = useApp((s) => s.plErr);
  const sim = useApp((s) => s.sim);
  const umode = useApp((s) => s.umode);
  const A = useApp.getState();
  const dp = places.find((p) => p.def);
  return (
    <Frame head={<Ttl title="마이" />}>
      <Sec first>내 정보</Sec>
      {meEdit ? (
        <form
          className="card fld form"
          style={{ gap: 8 }}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            A.meSave(String(f.get("name")), String(f.get("pass")));
          }}
        >
          <label>
            이름
            <input type="text" name="name" defaultValue={me.name} placeholder="이름" />
          </label>
          <label>
            여권 만료일
            <input type="date" name="pass" defaultValue={me.passport} />
          </label>
          <small style={{ margin: 0 }}>여권 만료일은 준비물 체크리스트에서 여행 후 6개월이 남는지 확인하는 데 써요.</small>
          <div className="btns" style={{ marginTop: 0 }}>
            <button type="button" className="btn line" onClick={() => A.setMeEdit(false)}>
              취소
            </button>
            <button className="btn" type="submit">
              저장
            </button>
          </div>
        </form>
      ) : (
        <div className="card prof">
          <div className="av">{(me.name || "?").slice(0, 1)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b style={{ fontSize: 16 }}>{me.name || "이름 없음"}</b>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              여권 만료 {me.passport || "미입력"} · 기본 출발지 {dp ? dp.name : "없음"} · 공항까지 {MODEN[lastMode]}
            </div>
          </div>
          <button className="mini" onClick={() => A.setMeEdit(true)}>
            수정
          </button>
        </div>
      )}
      <Sec n={trips}>내 여행 기록</Sec>
      <TripsList />
      <Sec n={places.length}>내 장소</Sec>
      {places.length ? (
        <div className="card">
          {places.map((p) => (
            <div className="gap" key={p.id}>
              <div>
                <b>{p.name}</b> {p.def && <span className="chip k">기본 출발지</span>}
                <small>{p.addr}</small>
              </div>
              {!p.def && (
                <button className="mini" onClick={() => A.placeDef(p.id)}>
                  기본으로
                </button>
              )}
              <button className="x" onClick={() => A.placeDel(p.id)}>
                삭제
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">아직 저장한 장소가 없어요. 집이나 회사를 추가해 두면 공항 가는 시간을 바로 계산해요.</div>
      )}
      <form
        className="card fld form"
        style={{ marginTop: 10, gap: 8 }}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          A.placeAdd(String(f.get("n")), String(f.get("a")));
          if (!useApp.getState().plErr) e.currentTarget.reset();
        }}
      >
        <div className="lb" style={{ margin: 0 }}>
          장소 추가
        </div>
        <input type="text" name="n" placeholder="이름 (예: 집)" aria-label="장소 이름" />
        <input type="text" name="a" placeholder="주소" aria-label="주소" />
        {plErr && (
          <p className="err" style={{ margin: 0 }}>
            {plErr}
          </p>
        )}
        <button className="btn" type="submit">
          추가
        </button>
      </form>
      <Sec>공항 도착 기준</Sec>
      <div className="card fld" style={{ fontSize: 13 }}>
        국제선 출발 <b>2시간 전</b>에 공항에 도착하는 것으로 계산해요.
      </div>

      <Sec n="더미 데이터">시연 설정</Sec>
      <div className="card fld form devbox" style={{ gap: 10 }}>
        <label>
          지금 시각 · {NOW().date.slice(5).replace("-", "/")} {clockText()}
          <select value={sim} onChange={(e) => A.setSim(e.target.value)}>
            {Object.entries(SIMS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
            <option value="real">기기 시계 (실제 지금)</option>
          </select>
        </label>
        <label>
          시작 데이터
          <select value={umode} onChange={(e) => A.resetUser(e.target.value as UserMode)}>
            <option value="org">오사카 여행 · 정리 완료</option>
            <option value="raw">오사카 여행 · 정리 전 (12곳 담음)</option>
            <option value="new">신규 사용자 · 여행 없음</option>
          </select>
        </label>
        <button type="button" className="btn line" onClick={() => A.resetUser(umode)}>
          시작 데이터로 되돌리기
        </button>
        <small style={{ margin: 0 }}>
          장소 검색·항공편·좌표·환율은 시연용 더미 데이터예요. 내가 바꾼 내용은 이 기기에만 저장돼요. 오사카 예: 라멘, 오코노미야키, 하루카스, 링크. 편명 예: KE723·KE724·OZ112.
        </small>
      </div>
    </Frame>
  );
}
