import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { SCHEMAS } from "../data/schemas";
import { CASE_THEME, CASE_ORDER } from "../data/theme";
import { API_BASE } from "../adapters";

// 화면 입력칸 목록 (범위는 최소/최대 두 칸으로 나눠요)
function flatControls(schema) {
  const out = [];
  schema.sections.forEach((s) =>
    s.fields.forEach((f) => {
      if (f.kind === "range") {
        out.push({ id: `${f.key}_min`, label: `${f.label} 최소`, unit: f.unit, def: String(f.min), neg: false });
        out.push({ id: `${f.key}_max`, label: `${f.label} 최대`, unit: f.unit, def: String(f.max), neg: false });
      } else {
        out.push({ id: f.key, label: f.label, unit: f.unit, def: String(f.value), neg: Boolean(f.allowNegative) });
      }
    })
  );
  return out;
}

function toNum(s) {
  return String(s).trim() === "" ? NaN : Number(s);
}

function InputForm({ caseId }) {
  const schema = SCHEMAS[caseId];
  const th = CASE_THEME[caseId] || { c1: "#2f5bea", c2: "#7c3aed", icon: "🧩", time: "" };
  const navigate = useNavigate();
  const controls = flatControls(schema);

  const defaults = {};
  controls.forEach((c) => (defaults[c.id] = c.def));

  const [vals, setVals] = useState(defaults);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const setVal = (id, v) => setVals((p) => ({ ...p, [id]: v }));
  const changed = controls.filter((c) => String(vals[c.id]).trim() !== c.def);

  // 서버로 보낼 값
  const params = {};
  controls.forEach((c) => (params[c.id] = toNum(vals[c.id])));

  // 입력값 검사
  const validate = () => {
    for (const c of controls) {
      const v = params[c.id];
      if (!Number.isFinite(v)) return `${c.label}을(를) 숫자로 입력해 주세요.`;
      if (!c.neg && v <= 0) return `${c.label}은(는) 0보다 커야 해요.`;
    }
    for (const s of schema.sections) {
      for (const f of s.fields) {
        if (f.kind === "range" && params[`${f.key}_min`] >= params[`${f.key}_max`]) {
          return `${f.label}의 최소는 최대보다 작아야 해요.`;
        }
      }
    }
    return "";
  };

  // 이론 검산 (입력값이 바뀌면 같이 바뀌어요)
  let theory = null;
  if (schema.theory) {
    try {
      theory = schema.theory(params);
    } catch (e) {
      theory = null;
    }
  }

  const run = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/cases/${caseId}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ params }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(typeof json.detail === "string" ? json.detail : "입력값을 확인해 주세요.");
        setBusy(false);
        return;
      }
      navigate(`/run/${caseId}?run=${json.run_id}`);
    } catch (err2) {
      setError("서버에 연결하지 못했어요. 서버가 켜져 있는지 확인하세요.");
      setBusy(false);
    }
  };

  const NumInput = ({ id, unit, pre }) => (
    <div className={"ig" + (String(vals[id]).trim() !== defaults[id] ? " chg" : "")}>
      {pre && <span className="ig-pre">{pre}</span>}
      <input
        type="number"
        step="any"
        value={vals[id]}
        onChange={(e) => setVal(id, e.target.value)}
        onWheel={(e) => e.target.blur()}
      />
      {unit && <span className="ig-unit">{unit}</span>}
    </div>
  );

  return (
    <div style={{ "--c1": th.c1, "--c2": th.c2 }}>
      <div className="stepper">
        <div className="stp on">
          <span className="n">1</span>입력
        </div>
        <span className="stp-line" />
        <div className="stp">
          <span className="n">2</span>실행
        </div>
        <span className="stp-line" />
        <div className="stp">
          <span className="n">3</span>결과
        </div>
      </div>

      <div className="case-hero">
        <div className="case-hero-ico">{th.icon}</div>
        <div>
          <h2>설계 입력 · {schema.title}</h2>
          <p>입력한 값으로 서버가 ANSYS 해석을 실제로 실행해요.</p>
        </div>
        {th.time && <span className="chip-time">⏱ 예상 {th.time}</span>}
      </div>

      <nav className="tabs">
        {CASE_ORDER.filter((id) => SCHEMAS[id]).map((id) => {
          const t = CASE_THEME[id];
          return (
            <Link
              key={id}
              to={"/input/" + id}
              className={"tab" + (id === caseId ? " on" : "")}
              style={{ "--tc1": t.c1, "--tc2": t.c2 }}
            >
              {t.icon} {SCHEMAS[id].title}
            </Link>
          );
        })}
      </nav>

      <form className="in-layout" onSubmit={run}>
        <div>
          {schema.sections.map((s, i) => (
            <section className="sec" key={s.name}>
              <div className="sec-head">
                <span className="sec-num">{i + 1}</span>
                <span className="sec-title">{s.name}</span>
              </div>
              {s.note && <div className="sec-note">{s.note}</div>}

              {s.fields.map((f) => (
                <div className="frow" key={f.key}>
                  <div className="flabel">{f.label}</div>
                  <div className="fctl">
                    {f.kind === "range" ? (
                      <>
                        <NumInput id={`${f.key}_min`} unit={f.unit} pre="최소" />
                        <span className="range-sep">~</span>
                        <NumInput id={`${f.key}_max`} unit={f.unit} pre="최대" />
                      </>
                    ) : (
                      <>
                        <NumInput id={f.key} unit={f.unit} />
                        <span className="fdef">기본 {f.value}</span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>

        <aside className="in-aside">
          <div className="aside-card">
            <div className="aside-title">요약</div>
            <div className="sum-name">
              <span className="sum-ico">{th.icon}</span>
              {schema.title}
            </div>
            {changed.length === 0 ? (
              <p className="sum-empty">기본값 그대로 실행해요. 값을 바꾸면 여기에 표시돼요.</p>
            ) : (
              <>
                <p className="sum-empty" style={{ marginBottom: 0 }}>
                  바꾼 값 {changed.length}개
                </p>
                <ul className="sum-list">
                  {changed.map((c) => (
                    <li key={c.id}>
                      <span>{c.label}</span>
                      <span>
                        <span className="sum-old">{c.def}</span> →{" "}
                        <span className="sum-new">
                          {String(vals[c.id]).trim() === "" ? "?" : vals[c.id]} {c.unit}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {theory && (
            <div className="theory-box">
              <b>이론 검산</b>
              {theory}
            </div>
          )}

          {error && <div className="form-err">{error}</div>}

          <button type="submit" className="run-btn" disabled={busy}>
            {busy ? "시작하는 중..." : "입력값으로 해석 시작 →"}
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => {
              setVals(defaults);
              setError("");
            }}
          >
            ↺ 기본값으로 되돌리기
          </button>
        </aside>
      </form>
    </div>
  );
}

function Input() {
  const { caseId } = useParams();
  if (!SCHEMAS[caseId]) return <div className="notice">아직 준비되지 않은 케이스예요.</div>;
  // key를 주면 케이스를 바꿀 때 입력값이 새로 만들어져요
  return <InputForm key={caseId} caseId={caseId} />;
}

export default Input;