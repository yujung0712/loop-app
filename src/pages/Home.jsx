import { Link } from "react-router-dom";
import { CASES } from "../data/cases";
import { DEMO } from "../adapters";

// 케이스마다 다른 색
const COLORS = {
  beam: ["#0ea5e9", "#2563eb"],
  pressure_vessel: ["#f97316", "#dc2626"],
  flange: ["#14b8a6", "#0f766e"],
  desk: ["#d97706", "#92400e"],
  tsb: ["#6366f1", "#4338ca"],
  fatigue: ["#ec4899", "#be185d"],
};

const DESCS = {
  beam: "고정단에 하중을 걸고 이론값과 비교해서 해석이 맞는지 검증해요.",
  pressure_vessel: "주관 · 노즐 · 패드 두께를 바꿔 가며 안전하고 가벼운 설계를 찾아요.",
  flange: "내압을 받는 플랜지 파이프의 가장 얇은 합격 두께를 찾아요.",
  desk: "다리 굵기와 상판 두께를 조합해서 부피가 가장 작은 책상을 찾아요.",
  tsb: "단차 봉의 지름을 반씩 좁혀서 허용 변위를 만족하는 최소 지름을 찾아요.",
  fatigue: "구멍 뚫린 판의 폭 · 두께 · 구멍 지름으로 수명과 질량을 함께 만족시켜요.",
};

const TIMES = {
  beam: "약 1분",
  flange: "약 2분",
  desk: "약 3분",
  tsb: "약 3분",
  fatigue: "약 5분",
  pressure_vessel: "약 10분",
};

// 카드 위쪽에 들어가는 구조물 그림 (흰색 선 그림)
function Art({ id }) {
  const common = {
    viewBox: "0 0 200 110",
    fill: "none",
    stroke: "#fff",
    strokeWidth: 2.5,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  const solid = "rgba(255,255,255,.92)";
  const soft = "rgba(255,255,255,.55)";

  if (id === "beam")
    return (
      <svg {...common}>
        <rect x="14" y="20" width="12" height="66" rx="2" fill={soft} stroke="none" />
        <rect x="26" y="42" width="142" height="14" rx="2" fill={solid} stroke="none" />
        <path d="M26 49 Q120 52 168 68" strokeDasharray="4 4" strokeWidth="2" />
        <path d="M168 8 V38 M161 31 L168 39 L175 31" />
      </svg>
    );

  if (id === "pressure_vessel")
    return (
      <svg {...common}>
        <rect x="28" y="50" width="144" height="46" rx="23" fill={solid} stroke="none" />
        <rect x="86" y="24" width="28" height="30" fill={solid} stroke="none" />
        <rect x="78" y="16" width="44" height="9" rx="2" fill="#fff" stroke="none" />
        <rect x="80" y="48" width="40" height="5" rx="2" fill={soft} stroke="none" />
        <text
          x="100"
          y="82"
          textAnchor="middle"
          fontSize="18"
          fontWeight="800"
          stroke="none"
          style={{ fill: "var(--c1)" }}
        >
          P
        </text>
      </svg>
    );

  if (id === "flange")
    return (
      <svg {...common}>
        <rect x="44" y="42" width="112" height="28" fill={solid} stroke="none" />
        <rect x="30" y="22" width="16" height="68" rx="3" fill="#fff" stroke="none" />
        <rect x="154" y="22" width="16" height="68" rx="3" fill="#fff" stroke="none" />
        <circle cx="38" cy="31" r="2.8" stroke="none" style={{ fill: "var(--c1)" }} />
        <circle cx="38" cy="81" r="2.8" stroke="none" style={{ fill: "var(--c1)" }} />
        <circle cx="162" cy="31" r="2.8" stroke="none" style={{ fill: "var(--c1)" }} />
        <circle cx="162" cy="81" r="2.8" stroke="none" style={{ fill: "var(--c1)" }} />
        <path d="M70 56 H130" strokeDasharray="3 5" strokeWidth="2" style={{ stroke: "var(--c1)" }} />
      </svg>
    );

  if (id === "desk")
    return (
      <svg {...common}>
        <rect x="26" y="40" width="148" height="12" rx="3" fill="#fff" stroke="none" />
        <rect x="36" y="52" width="12" height="46" rx="2" fill={solid} stroke="none" />
        <rect x="152" y="52" width="12" height="46" rx="2" fill={solid} stroke="none" />
        <path d="M100 6 V32 M93 26 L100 34 L107 26" />
      </svg>
    );

  if (id === "tsb")
    return (
      <svg {...common}>
        <rect x="90" y="24" width="20" height="40" fill={solid} stroke="none" />
        <rect x="70" y="62" width="60" height="32" rx="3" fill="#fff" stroke="none" />
        <path d="M100 20 V6 M93 13 L100 5 L107 13" />
        <path d="M60 99 H140" strokeWidth="3" />
      </svg>
    );

  // fatigue
  return (
    <svg {...common}>
      <rect x="32" y="34" width="136" height="54" rx="4" fill={solid} stroke="none" />
      <circle cx="100" cy="61" r="12" stroke="none" style={{ fill: "var(--c2)" }} />
      <path d="M32 18 q11 -14 22 0 t22 0 t22 0 t22 0 t22 0 t22 0" strokeWidth="2" />
      <path d="M172 54 H192 M185 48 L192 54 L185 60" strokeWidth="2" />
      <path d="M28 68 H8 M15 62 L8 68 L15 74" strokeWidth="2" />
    </svg>
  );
}

function CaseCard({ c, index }) {
  const opt = c.kind !== "검증";
  const [c1, c2] = COLORS[c.id] || ["#2f5bea", "#7c3aed"];
  return (
    <div
      className={"cc " + (c.ready ? "ready" : "soon")}
      style={{ "--c1": c1, "--c2": c2, animationDelay: `${index * 70}ms` }}
    >
      <div className="cc-art">
        <Art id={c.id} />
        <span className="cc-badge">{c.kind}</span>
      </div>

      <div className="cc-body">
        <div className="cc-title">{c.name}</div>
        <p className="cc-desc">{DESCS[c.id] || ""}</p>

        <div className="cc-rows">
          <div className="cc-row">
            <div className="cc-row-ico">🔎</div>
            <div>
              <div className="cc-row-label">탐색 방식</div>
              <div className="cc-row-val">{c.method}</div>
            </div>
          </div>
          <div className="cc-row">
            <div className="cc-row-ico">🎯</div>
            <div>
              <div className="cc-row-label">판정 기준</div>
              <div className="cc-row-val">{c.criterion}</div>
            </div>
          </div>
        </div>

        {c.ready ? (
          <>
            {!DEMO && (
              <div className="cc-tags">
                {TIMES[c.id] && <span className="tag">⏱ 예상 {TIMES[c.id]}</span>}
                {opt && <span className="tag">↻ 반복 탐색</span>}
                {c.id === "pressure_vessel" && (
                  <span className="tag tag-warn">해석 모델 검증 중</span>
                )}
              </div>
            )}
            <div className="cc-actions">
              {!DEMO && (
                <Link to={"/input/" + c.id} className="cc-btn cc-btn-main">
                  입력 · 실행
                </Link>
              )}
              <Link
                to={"/result/" + c.id}
                className={"cc-btn " + (DEMO ? "cc-btn-main cc-btn-solo" : "cc-btn-sub")}
              >
                결과 보기
              </Link>
            </div>
          </>
        ) : (
          <div className="soon-text">준비 중</div>
        )}
      </div>
    </div>
  );
}

function Home() {
  const readyCount = CASES.filter((c) => c.ready).length;
  return (
    <div>
      <section className="hero-banner">
        <h2 className="hero-title">설계 변수만 입력하면,
          <br />
          구조해석과 설계 검증을 자동으로.
        </h2>
        <p className="hero-sub">
          ANSYS로 형상 생성부터 메시, 해석, 허용값 평가까지 수행하고, 기준을 넘으면 설계를
          바꿔서 다시 해석해요. 사람이 하던 반복 판단을 시스템이 대신해요.
        </p>

        <div className="flow">
          {["입력", "형상 생성", "메시", "해석", "허용값 평가"].map((s, i) => (
            <span key={s} style={{ display: "contents" }}>
              {i > 0 && <span className="flow-arrow">→</span>}
              <span className="flow-step">{s}</span>
            </span>
          ))}
          <span className="flow-arrow">→</span>
          <span className="flow-loop">↻ 불합격이면 반복</span>
        </div>

        <div className="hero-pills">
          <div className="hero-pill">
            <span className="pill-tag v">검증</span>
            설계 하나를 해석해서 이론값과 비교해요
          </div>
          <div className="hero-pill">
            <span className="pill-tag o">최적화</span>
            설계를 바꿔 가며 가장 좋은 설계를 찾아요
          </div>
        </div>
      </section>

      {DEMO && (
        <div className="notice">
          <b>데모 버전이에요.</b> 미리 해석해 둔 결과만 볼 수 있어요. 해석을 직접 실행하는
          기능은 ANSYS가 설치된 컴퓨터에서만 돼요.
        </div>
      )}

      <div className="section-head">
        <h3>케이스 선택</h3>
        <span>
          {DEMO
            ? `${readyCount}개 케이스의 결과를 볼 수 있어요`
            : '"결과 보기"는 마지막으로 실행한 결과를 보여 줘요'}
        </span>
      </div>

      <div className="cards">
        {CASES.map((c, i) => (
          <CaseCard key={c.id} c={c} index={i} />
        ))}
      </div>
    </div>
  );
}

export default Home;