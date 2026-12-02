"use client";
import { CITIES } from "@/lib/domain/data";
import { NOW } from "@/lib/domain/engine";
import { useApp } from "@/lib/store";
import { Back, Frame, Ttl } from "../ui";

export function CreateForm() {
  const err = useApp((s) => s.createErr);
  const create = useApp((s) => s.createTrip);
  const n = NOW().date;
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        create(String(f.get("city")), String(f.get("s")), String(f.get("e")));
      }}
    >
      <label>
        도시
        <select name="city">
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="two">
        <label>
          가는 날
          <input type="date" name="s" defaultValue="2026-12-18" min={n} />
        </label>
        <label>
          오는 날
          <input type="date" name="e" defaultValue="2026-12-20" min={n} />
        </label>
      </div>
      {err && (
        <p className="err" style={{ margin: 0 }}>
          {err}
        </p>
      )}
      <button className="btn" type="submit">
        다음 · 여행 뼈대 만들기
      </button>
      <p className="hint" style={{ margin: 0 }}>
        다음 단계에서 항공편 → 메인 여행지 → 숙소 순서로 정해요. 건너뛰어도 돼요.
      </p>
    </form>
  );
}

export function CreateScreen() {
  return (
    <Frame head={<><Back /><Ttl title="새 여행" /></>}>
      <h2 className="h2">어디로 가요?</h2>
      <p className="sub">도시와 날짜부터 정해요.</p>
      <CreateForm />
    </Frame>
  );
}
