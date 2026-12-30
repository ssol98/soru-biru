"use client";
import { useRef } from "react";
import { B, BI, CAT, EX } from "@/lib/domain/data";
import { P, range } from "@/lib/domain/engine";
import type { Item } from "@/lib/domain/types";
import { curTrip, useApp } from "@/lib/store";
import { Back, Frame, Sec, Ttl } from "../ui";

export function CollectScreen() {
  const t = useApp(curTrip)!;
  const err = useApp((s) => s.err);
  const target = useApp((s) => s.target);
  const busy = useApp((s) => s.busy);
  const A = useApp.getState();
  const inp = useRef<HTMLInputElement>(null);

  const saved = t.items.filter((i) => i.status === "saved"),
    plan = t.items.filter((i) => i.status === "plan"),
    pass = t.items.filter((i) => i.status === "pass");
  const byPos = (a: Item, b: Item) => a.day! - b.day! || BI[a.block!] - BI[b.block!];
  const mains = plan.filter((i) => i.main).sort(byPos),
    others = plan.filter((i) => !i.main).sort(byPos);

  const Row = ({ it, right }: { it: Item; right?: React.ReactNode }) => {
    const p = P(it);
    return (
      <div className={`card pitem ${it.main ? "is-main" : it.status === "saved" ? "is-note" : it.status === "pass" ? "is-pass" : ""}`}>
        <div className="ic">{it.main ? "★" : CAT[p.cat].slice(0, 2)}</div>
        <div className="nm">
          <b>{p.name}</b>
          <small>
            {it.main ? "메인 · " : ""}
            {CAT[p.cat]} · {p.area} · {p.dur}분
          </small>
        </div>
        {right}
      </div>
    );
  };
  const Tag = ({ it }: { it: Item }) => (
    <span className="where" style={{ background: B(it.block!).c }}>
      {it.day}일차 {B(it.block!).n}
    </span>
  );

  return (
    <Frame head={<><Back /><Ttl title="담기" sub={`${t.city} · ${range(t)}`} /></>}>
      <h2 className="h2">어디 가고 싶어요?</h2>
      <p className="sub">순서는 신경 쓰지 말고 생각나는 대로 던져두세요. 메인 여행지 근처로 짜 드려요.</p>
      <form
        className="addbox"
        onSubmit={(e) => {
          e.preventDefault();
          A.recognize(inp.current!.value);
        }}
      >
        <input ref={inp} type="text" autoComplete="off" placeholder="가게 이름, 하고 싶은 것, 링크 아무거나" aria-label="담을 장소 입력" autoFocus={!!target} />
        <button type="submit" disabled={busy}>{busy ? "찾는 중" : "담기"}</button>
      </form>
      {err ? <p className="err">{err}</p> : <p className="hint">인스타·블로그 링크를 붙여넣으면 글 속 장소를 찾아요.</p>}
      {target && (
        <div className="target">
          <span>
            담으면{" "}
            <b>
              {target.d}일차 {B(target.b).n}
            </b>
            에 바로 넣어요
          </span>
          <button className="mini" onClick={A.untarget}>
            취소
          </button>
        </div>
      )}
      <div className="ex">
        <b>예시로 넣어보기 (데모)</b>
        {(EX[t.city] || []).map((x) => (
          <button
            key={x}
            onClick={() => {
              inp.current!.value = x;
              A.recognize(x);
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {mains.length > 0 && (
        <>
          <Sec n={`${mains.length}곳`}>메인 여행지</Sec>
          <div className="plist">
            {mains.map((i) => (
              <Row key={i.uid} it={i} right={<Tag it={i} />} />
            ))}
          </div>
        </>
      )}
      {!t.organized ? (
        <>
          <Sec n={`${saved.length}곳`}>담은 곳</Sec>
          <div className="plist">
            {saved.length ? saved.slice().reverse().map((i) => <Row key={i.uid} it={i} />) : <div className="empty">아직 담은 곳이 없어요.</div>}
          </div>
        </>
      ) : (
        <>
          {saved.length > 0 && (
            <>
              <Sec n={`${saved.length}곳`}>아직 일정에 없는 곳</Sec>
              <div className="plist">
                {saved
                  .slice()
                  .reverse()
                  .map((i) => (
                    <Row
                      key={i.uid}
                      it={i}
                      right={
                        <button className="mini" onClick={() => A.fill(i.uid)}>
                          빈 자리에 넣기
                        </button>
                      }
                    />
                  ))}
              </div>
            </>
          )}
          <Sec n={`${others.length}곳`}>일정에 있는 곳</Sec>
          <div className="plist">{others.length ? others.map((i) => <Row key={i.uid} it={i} right={<Tag it={i} />} />) : <div className="empty">일정에 있는 곳이 없어요.</div>}</div>
        </>
      )}
      {pass.length > 0 && (
        <>
          <Sec n={`${pass.length}곳`}>못 간 곳</Sec>
          <div className="plist">
            {pass.map((i) => (
              <Row
                key={i.uid}
                it={i}
                right={
                  <button className="mini" onClick={() => A.askDay(i.uid, "readd")}>
                    다시 넣기
                  </button>
                }
              />
            ))}
          </div>
        </>
      )}
      <div className="cta">
        {t.organized ? (
          <button className="btn line" onClick={A.askReorg}>
            처음부터 다시 정리하기
          </button>
        ) : (
          <button className="btn tag" disabled={!saved.length} onClick={() => A.organize()}>
            J처럼 정리하기 · {saved.length}곳
          </button>
        )}
      </div>
    </Frame>
  );
}
