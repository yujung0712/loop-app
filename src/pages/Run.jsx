import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { API_BASE } from "../adapters";
import { CASE_THEME, CASE_ORDER } from "../data/theme";

// 실제로 해석을 돌릴 수 있는 케이스
const RUNNABLE = ["flange", "beam", "desk", "pressure_vessel", "tsb", "fatigue"];

// 플랜지 / 책상 / 압력용기 / TSB / 피로 단계
const STEPS = ["입력", "형상 생성", "메시 크기", "메시 생성", "해석", "허용값 평가", "결과 출력"];
// 외팔보용 단계
const BEAM_STEPS = ["입력", "형상 생성", "메시 생성", "ANSYS 연결", "해석", "결과 정리", "결과 출력"];

// 케이스별 화면 설정
const RUN_INFO = {
  flange: {
    title: "플랜지 파이프",
    hint: "서버가 노트북의 ANSYS로 실제 해석을 돌려요. 1~2분 걸려요.",
    steps: STEPS,
    labels: {
      pipe_thk_min: "두께 최소(mm)",
      pipe_thk_max: "두께 최대(mm)",
      stress_limit_MPa: "허용응력(MPa)",
      tol_mm: "허용오차(mm)",
      length: "길이(mm)",
      inner_d: "내경(mm)",
      flange_outer_d: "플랜지 외경(mm)",
      flange_thk: "플랜지 두께(mm)",
      bolt_holes: "볼트 구멍(개)",
      pressure_MPa: "내압(MPa)",
    },
  },
  desk: {
    title: "책상",
    hint: "서버가 노트북의 ANSYS로 해석을 여러 번 돌려요. 설정에 따라 3분 이상 걸릴 수 있어요.",
    steps: STEPS,
    labels: {
      leg_size_mm_min: "다리 굵기 최소(mm)",
      leg_size_mm_max: "다리 굵기 최대(mm)",
      tabletop_thk_mm_min: "상판 두께 최소(mm)",
      tabletop_thk_mm_max: "상판 두께 최대(mm)",
      stress_limit_MPa: "허용응력(MPa)",
      max_eval: "최대 해석 횟수",
      tabletop_length: "상판 길이(mm)",
      tabletop_width: "상판 폭(mm)",
      desk_height: "책상 높이(mm)",
      load_N: "하중(N)",
      E_MPa: "탄성계수(MPa)",
    },
  },
  pressure_vessel: {
    title: "압력용기",
    hint: "서버가 노트북의 ANSYS로 해석을 여러 번 돌려요. 보통 10분 안팎 걸려요. ※ 이 케이스는 해석 모델에 알려진 문제가 있어서 결과를 그대로 믿으면 안 돼요 (결과 화면의 자동 점검 참고).",
    steps: STEPS,
    labels: {
      main_thk_min: "주관 두께 최소(mm)",
      main_thk_max: "주관 두께 최대(mm)",
      nozzle_thk_min: "노즐 두께 최소(mm)",
      nozzle_thk_max: "노즐 두께 최대(mm)",
      pad_thk_min: "패드 두께 최소(mm)",
      pad_thk_max: "패드 두께 최대(mm)",
      stress_limit_MPa: "허용응력(MPa)",
      weight_limit_N: "자중 제한(N)",
      max_eval: "최대 해석 횟수",
      main_length: "주관 길이(mm)",
      main_inner_d: "주관 안지름(mm)",
      nozzle_length: "노즐 길이(mm)",
      nozzle_inner_d: "노즐 안지름(mm)",
      pad_outer_d: "패드 바깥지름(mm)",
      pressure_MPa: "내압(MPa)",
    },
  },
  tsb: {
    title: "TSB 봉",
    hint: "서버가 노트북의 ANSYS로 지름을 반씩 좁혀 가며 해석해요. 해석 한 번에 약 40초, 허용오차 0.5 mm면 약 8번(5분 안팎)이에요.",
    steps: STEPS,
    labels: {
      cyl_d_min: "지름 최소(mm)",
      cyl_d_max: "지름 최대(mm)",
      u_limit_mm: "허용 변위(mm)",
      tol_mm: "허용오차(mm)",
      max_iter: "최대 반복 횟수",
      L_total: "전체 길이(mm)",
      L_sq: "사각 구간 길이(mm)",
      sq_w: "사각 폭(mm)",
      sq_h: "사각 높이(mm)",
      load_N: "하중(N)",
      E_MPa: "탄성계수(MPa)",
      lc_mm: "메시 크기(mm)",
    },
  },
  fatigue: {
    title: "구멍 뚫린 판 피로",
    hint: "서버가 노트북의 ANSYS로 설계를 하나씩 바꿔 가며 해석해요. 설계 하나에 최대·최소 변위를 두 번 계산하고 약 20초, 보통 15~20개를 해석해서 5~10분 걸려요.",
    steps: STEPS,
    labels: {
      plate_width_min: "판 폭 최소(mm)",
      plate_width_max: "판 폭 최대(mm)",
      plate_thk_min: "판 두께 최소(mm)",
      plate_thk_max: "판 두께 최대(mm)",
      hole_d_min: "구멍 지름 최소(mm)",
      hole_d_max: "구멍 지름 최대(mm)",
      min_life_cycles: "필요 수명(사이클)",
      max_mass_kg: "허용 질량(kg)",
      max_eval: "최대 해석 횟수",
      plate_length: "판 길이(mm)",
      ux_max_mm: "최대 반복 변위(mm)",
      E_MPa: "탄성계수(MPa)",
      Su_MPa: "인장강도(MPa)",
      lc_global_mm: "전체 메시 크기(mm)",
      lc_hole_mm: "구멍 주변 메시 크기(mm)",
    },
  },
  beam: {
    title: "외팔보",
    hint: "서버가 노트북의 ANSYS로 실제 해석을 돌려요. 외팔보는 해석을 1번만 하고, 1~2분 걸려요.",
    steps: BEAM_STEPS,
    labels: {
      length: "보 길이(mm)",
      width: "폭(mm)",
      height: "높이(mm)",
      E_MPa: "탄성계수(MPa)",
      nu: "포아송비",
      load_N: "하중(N)",
      lc_mm: "메시 크기(mm)",
    },
  },
};

// 사이클 수를 읽기 좋게: 3400000 -> 3.40×10⁶
function fmtCycles(n) {
  if (!(n > 0)) return "0";
  const exp = Math.floor(Math.log10(n));
  const mant = n / Math.pow(10, exp);
  const sup = String(exp)
    .split("")
    .map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)] ?? c)
    .join("");
  return `${mant.toFixed(2)}×10${sup}`;
}

// 초 -> "2분 5초"
function fmtTime(s) {
  if (s == null) return "0초";
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return m > 0 ? `${m}분 ${r}초` : `${r}초`;
}

// ---- 로그 한 줄을 보고 지금 어느 단계인지 추정해요 (모르면 null) ----
function flangeStepOf(line) {
  if (line.includes("[RESULT]") || line.includes("[BISECTION]")) return 5;
  if (line.includes("post done")) return 5;
  if (line.includes("solve done") || line.includes("POST1") || line.includes("save PNG")) return 5;
  if (line.includes("SOLU start") || line.includes("fixed base nodes") || line.includes("pressure="))
    return 4;
  if (line.includes("extract done")) return 3;
  if (line.includes("[2/3]") || line.includes("[MAPDL]")) return 3;
  if (line.includes("mesh.generate") || line.includes("[GMSH] detect")) return 3;
  if (line.includes("[GMSH] initialize")) return 2;
  if (line.includes("[1/3]") || line.includes("[EVAL") || line.includes("[ITER")) return 1;
  return null;
}

// ---- 외팔보: 로그를 보고 지금 단계를 추정해요 ----
function beamActive(lines, done) {
  if (done) return BEAM_STEPS.length;
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i];
    if (l.includes("[DONE]")) return 5;
    if (l.includes("[MAPDL] launched")) return 4;
    if (l.includes("[MAPDL] launch") || l.includes("FIXED nodes") || l.includes("[GMSH] nodes="))
      return 3;
    if (l.includes("Step File Name")) return 2;
    if (l.includes("[GMSH] build")) return 1;
  }
  return 1;
}

// 외팔보 결과 요약에 보여줄 줄
const BEAM_SUMMARY_KEYS = [
  "MAPDL LOAD UZ avg",
  "EB tip UZ",
  "UZ error vs EB",
  "MAPDL max SEQV",
  "EB max bend stress",
];

// "[RESULT] ..." 줄을 읽기 좋게 바꿔요
// 돌려주는 값: { design, metric, sub, ratio, status(ok/warn/bad/fail), label }
function describeResult(line, evalLine, pvLimit) {
  // 피로: life=... cycles | min_life=... | mass=... kg | max_mass=... kg | feasible=...
  const ft = line.match(
    /life=([\d.eE+-]+) cycles \| min_life=([\d.eE+-]+) cycles \| mass=([\d.eE+-]+) kg \| max_mass=([\d.eE+-]+) kg \| feasible=(True|False)/
  );
  if (ft) {
    const life = Number(ft[1]);
    const minLife = Number(ft[2]);
    const mass = Number(ft[3]);
    const ok = ft[5] === "True";
    const lifeOk = life >= minLife;
    let design = "";
    if (evalLine) {
      const d = evalLine.match(/W=([\d.]+) \| T=([\d.]+) \| D=([\d.]+)/);
      if (d) design = `폭 ${Number(d[1])} · 두께 ${Number(d[2])} · 구멍 ${Number(d[3])} mm`;
    }
    return {
      design,
      metric: `${fmtCycles(life)} 사이클`,
      sub: `질량 ${mass.toFixed(2)} kg · 필요 수명 ${fmtCycles(minLife)}`,
      ratio: null,
      status: ok ? "ok" : lifeOk ? "warn" : "bad",
      label: ok ? "합격" : lifeOk ? "질량 초과" : "수명 부족",
    };
  }

  // TSB: Uabs=... mm | limit=... mm | feasible=...
  const ts = line.match(/Uabs=([\d.eE+-]+) mm \| limit=([\d.eE+-]+) mm \| feasible=(True|False)/);
  if (ts) {
    let design = "";
    if (evalLine) {
      const d = evalLine.match(/cyl_d = ([\d.]+) mm/);
      if (d) design = `지름 ${Number(d[1]).toFixed(3)} mm`;
    }
    const v = Number(ts[1]);
    const lim = Number(ts[2]);
    const ok = ts[3] === "True";
    return {
      design,
      metric: `${v.toFixed(3)} mm`,
      sub: `허용 ${lim} mm`,
      ratio: v / lim,
      status: ok ? "ok" : "bad",
      label: ok ? "합격" : "불합격",
    };
  }

  // 압력용기: Smax=... | self-weight=... | feasible=...
  const pv = line.match(
    /Smax=([\d.eE+-]+) MPa \| self-weight=([\d.eE+-]+) N \| feasible=(True|False)/
  );
  if (pv) {
    let design = "";
    if (evalLine) {
      const d = evalLine.match(
        /main_wall_thk=([\d.]+) \| nozzle_wall_thk=([\d.]+) \| pad_thk=([\d.]+)/
      );
      if (d) design = `주관 ${Number(d[1])} · 노즐 ${Number(d[2])} · 패드 ${Number(d[3])} mm`;
    }
    const smax = Number(pv[1]);
    // 풀리지 않은 설계에는 서버 코드가 정확히 10000 MPa를 줘요
    if (Math.abs(smax - 10000) < 0.001) {
      return {
        design,
        metric: "—",
        sub: "ANSYS가 풀지 못해서 불합격으로 처리했어요",
        ratio: null,
        status: "fail",
        label: "풀지 못함",
      };
    }
    const ok = pv[3] === "True";
    return {
      design,
      metric: `${smax.toFixed(1)} MPa`,
      sub: `허용 ${pvLimit} MPa`,
      ratio: smax / pvLimit,
      status: ok ? "ok" : "bad",
      label: ok ? "합격" : "불합격",
    };
  }

  // 플랜지 / 책상: Smax=... | limit=... | feasible=... | thk=... (또는 volume=...)
  const m = line.match(
    /Smax=([\d.eE+-]+) MPa \| limit=([\d.eE+-]+) MPa \| feasible=(True|False)(?: \| (.*))?/
  );
  if (!m) return null;
  const extra = m[4] || "";
  let design = "";
  const thk = extra.match(/thk=([\d.]+) mm/);
  if (thk) design = `두께 ${Number(thk[1]).toFixed(3)} mm`;
  const vol = extra.match(/volume=([\d.eE+-]+)/);
  if (evalLine) {
    const d = evalLine.match(/leg_size = ([\d.]+) mm \| tabletop_thk = ([\d.]+) mm/);
    if (d) design = `다리 ${Number(d[1])} · 상판 ${Number(d[2])} mm`;
  }
  const v = Number(m[1]);
  const lim = Number(m[2]);
  const ok = m[3] === "True";
  return {
    design,
    metric: `${v.toFixed(2)} MPa`,
    sub: vol ? `허용 ${lim} MPa · 부피 ${(Number(vol[1]) / 1e6).toFixed(2)} L` : `허용 ${lim} MPa`,
    ratio: v / lim,
    status: ok ? "ok" : "bad",
    label: ok ? "합격" : "불합격",
  };
}

// 원형 진행률 게이지
function Ring({ percent }) {
  const r = 48;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring">
      <svg width="116" height="116" viewBox="0 0 116 116">
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--c1)" }} />
            <stop offset="100%" style={{ stopColor: "var(--c2)" }} />
          </linearGradient>
        </defs>
        <circle className="ring-bg" cx="58" cy="58" r={r} fill="none" strokeWidth="10" />
        <circle
          className="ring-fg"
          cx="58"
          cy="58"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - percent / 100)}
        />
      </svg>
      <div className="ring-txt">
        <span>
          {percent}
          <small style={{ fontSize: 14, marginLeft: 1 }}>%</small>
        </span>
      </div>
    </div>
  );
}

// 위쪽 진행 표시 (입력 -> 실행 -> 결과)
function Stepper({ stage }) {
  // stage: 0 = 실행 대기/진행 중, 1 = 실행 완료
  return (
    <div className="stepper">
      <div className="stp done">
        <span className="n">✓</span>입력
      </div>
      <span className="stp-line" />
      <div className={"stp " + (stage === 1 ? "done" : "on")}>
        <span className="n">{stage === 1 ? "✓" : "2"}</span>실행
      </div>
      <span className="stp-line" />
      <div className={"stp " + (stage === 1 ? "on" : "")}>
        <span className="n">3</span>결과
      </div>
    </div>
  );
}

/* ---------- 실제 해석 (서버가 ANSYS를 돌려요) ---------- */
function RealRun({ caseId }) {
  const cfg = RUN_INFO[caseId];
  const th = CASE_THEME[caseId] || { c1: "#2f5bea", c2: "#7c3aed", icon: "🧩", time: "" };
  const isBeam = caseId === "beam";
  const isDesk = caseId === "desk";
  const isPV = caseId === "pressure_vessel";
  const isTsb = caseId === "tsb";
  const isFatigue = caseId === "fatigue";
  const [searchParams, setSearchParams] = useSearchParams();
  const runId = searchParams.get("run");
  const [info, setInfo] = useState(null);
  const [message, setMessage] = useState("");
  const [starting, setStarting] = useState(false);
  const logRef = useRef(null);

  // 2초마다 서버에 진행 상황을 물어봐요
  useEffect(() => {
    if (!runId) {
      setInfo(null);
      return;
    }
    let stop = false;
    const load = () =>
      fetch(`${API_BASE}/api/runs/${runId}`)
        .then((res) => {
          if (!res.ok) throw new Error("not found");
          return res.json();
        })
        .then((json) => {
          if (!stop) {
            setInfo(json);
            setMessage("");
          }
          return json;
        })
        .catch(() => {
          if (!stop)
            setMessage(
              "진행 상황을 불러오지 못했어요. 서버가 켜져 있는지 확인하세요. (서버를 다시 켰다면 해석을 다시 시작해야 해요.)"
            );
          return null;
        });
    load();
    const id = setInterval(() => {
      load().then((json) => {
        if (json && json.status !== "running") clearInterval(id);
      });
    }, 2000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [runId]);

  const logLines = info ? info.log : [];

  // 로그가 늘어나면 맨 아래로 스크롤
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logLines.length]);

  const params = info && info.params ? info.params : {};
  const hasParams = Object.keys(params).length > 0;

  // 같은 입력값으로 (없으면 서버 기본값으로) 시작
  const start = async () => {
    setStarting(true);
    setMessage("");
    try {
      const res = await fetch(`${API_BASE}/api/cases/${caseId}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ params }),
      });
      const json = await res.json();
      if (!res.ok)
        setMessage(typeof json.detail === "string" ? json.detail : "해석을 시작하지 못했어요.");
      else setSearchParams({ run: json.run_id });
    } catch (e) {
      setMessage("서버에 연결하지 못했어요. 서버가 켜져 있는지 확인하세요.");
    }
    setStarting(false);
  };

  const status = info ? info.status : null;
  const running = status === "running";
  const done = status === "done";
  const failed = status === "failed";
  const evalLines = info && info.eval_lines ? info.eval_lines : [];

  // 지금 단계 추정
  let active = 0;
  if (info) {
    if (isBeam) {
      active = beamActive(logLines, done);
    } else {
      active = 1;
      for (let i = logLines.length - 1; i >= 0; i--) {
        const s = flangeStepOf(logLines[i]);
        if (s !== null) {
          active = s;
          break;
        }
      }
      if (done) active = cfg.steps.length;
    }
  }

  // 예상 해석 횟수 (추정)
  let est;
  if (isTsb) {
    const lo = params.cyl_d_min ?? 40;
    const hi = params.cyl_d_max ?? 120;
    const tol = params.tol_mm ?? 0.01;
    const maxIter = params.max_iter ?? 20;
    est = Math.max(1, Math.min(maxIter, Math.ceil(Math.log2((hi - lo) / tol))));
  } else if (isPV || isFatigue) {
    est = 18;
  } else if (isDesk) {
    const legMin = params.leg_size_mm_min ?? 30;
    const legMax = params.leg_size_mm_max ?? 70;
    est = (Math.floor((legMax - legMin) / 10) + 1) * 2 + 8;
  } else {
    const lo = params.pipe_thk_min ?? 5;
    const hi = params.pipe_thk_max ?? 15;
    const tol = params.tol_mm ?? 0.5;
    est = Math.max(2, 2 + Math.ceil(Math.log2((hi - lo) / tol)));
  }
  const completed = info ? info.results.length : 0;

  // 진행률
  let percent = 0;
  if (isBeam) {
    const table = [0, 10, 30, 50, 70, 90, 95];
    percent = done ? 100 : info ? table[Math.min(active, 6)] : 0;
  } else {
    percent = done ? 100 : Math.min(95, Math.round((completed / est) * 100));
  }

  // 지금 평가 중인 설계 (가장 최근 [EVAL ...] 또는 [ITER ...] 줄)
  let current = null;
  const lastEval = evalLines.length > 0 ? evalLines[evalLines.length - 1] : "";
  if (lastEval) {
    const f = lastEval.match(/wall_thk = ([\d.]+) mm/);
    const d = lastEval.match(/leg_size = ([\d.]+) mm \| tabletop_thk = ([\d.]+) mm/);
    const p = lastEval.match(
      /main_wall_thk=([\d.]+) \| nozzle_wall_thk=([\d.]+) \| pad_thk=([\d.]+)/
    );
    const t = lastEval.match(/cyl_d = ([\d.]+) mm/);
    const ft = lastEval.match(/W=([\d.]+) \| T=([\d.]+) \| D=([\d.]+)/);
    if (f) current = `지금 두께 ${Number(f[1])} mm 평가 중`;
    else if (d) current = `지금 다리 ${Number(d[1])} · 상판 ${Number(d[2])} mm 평가 중`;
    else if (p)
      current = `지금 주관 ${Number(p[1])} · 노즐 ${Number(p[2])} · 패드 ${Number(p[3])} mm 평가 중`;
    else if (t) current = `지금 지름 ${Number(t[1]).toFixed(2)} mm 평가 중`;
    else if (ft)
      current = `지금 폭 ${Number(ft[1])} · 두께 ${Number(ft[2])} · 구멍 ${Number(ft[3])} mm 평가 중`;
  }

  // 외팔보: 해석 요약 (이름 = 값)
  const beamRows = logLines
    .filter((l) => BEAM_SUMMARY_KEYS.some((k) => l.includes(k)))
    .map((l) => {
      const t = l.replace(/\s+/g, " ").trim();
      const i = t.indexOf("=");
      return i > 0 ? [t.slice(0, i).trim(), t.slice(i + 1).trim()] : [t, ""];
    });

  // 상태에 따른 문구
  const title = !info ? "시작 대기" : running ? "해석 중" : done ? "해석 완료" : "해석 실패";
  const chipText = !info ? "대기 중" : running ? "실행 중" : done ? "✓ 완료" : "✕ 실패";

  const pipeActive = info ? active : -1;

  return (
    <div style={{ "--c1": th.c1, "--c2": th.c2 }}>
      <Stepper stage={done ? 1 : 0} />

      <div className="case-hero">
        <div className="case-hero-ico">{th.icon}</div>
        <div>
          <h2>실행 · {cfg.title}</h2>
          <p>서버가 ANSYS로 해석하는 과정을 실시간으로 보여 줘요.</p>
        </div>
        <span className={"chip-time" + (running ? " st-live" : "")}>{chipText}</span>
      </div>

      <nav className="tabs">
        {CASE_ORDER.filter((id) => RUNNABLE.includes(id)).map((id) => {
          const t = CASE_THEME[id];
          return (
            <Link
              key={id}
              to={"/run/" + id}
              className={"tab" + (id === caseId ? " on" : "")}
              style={{ "--tc1": t.c1, "--tc2": t.c2 }}
            >
              {t.icon} {RUN_INFO[id].title}
            </Link>
          );
        })}
      </nav>

      <div className="sec-note" style={{ marginTop: 0 }}>
        {cfg.hint}
      </div>

      {/* 이번 실행의 입력값 */}
      {info && (
        <div className="panel">
          <div className="panel-head">
            <h3>이번 실행 입력값</h3>
            <span>{hasParams ? `${Object.keys(params).length}개` : "기본값"}</span>
          </div>
          {hasParams ? (
            <div className="chips">
              {Object.entries(params).map(([k, v]) => {
                const label = cfg.labels[k] || k;
                return (
                  <span className="pchip" key={k}>
                    {label} <b>{v}</b>
                  </span>
                );
              })}
            </div>
          ) : (
            <div style={{ fontSize: 14, color: "var(--muted)" }}>
              입력 화면을 거치지 않아 서버의 기본값으로 실행했어요.
            </div>
          )}
        </div>
      )}

      {/* 진행률 */}
      <div className="panel">
        <div className="prog">
          <Ring percent={percent} />
          <div className="prog-body">
            <div className="prog-title">{title}</div>
            <div className="prog-sub">
              {isBeam
                ? "해석 1회"
                : `해석 ${completed}회 완료 · 예상 약 ${est}회`}
              {info && ` · 경과 ${fmtTime(info.elapsed_s)}`}
            </div>
            {running && current && <div className="prog-now">{current}</div>}
            <div className="bar">
              <div className={"bar-fill" + (running ? " live" : "")} style={{ width: percent + "%" }} />
            </div>
            {(isDesk || isPV || isFatigue) && (
              <p className="prog-hint">
                탐색 중에 해석 횟수가 달라질 수 있어서 예상 횟수는 대략적인 값이에요.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 7단계 */}
      <div className="panel">
        <div className="panel-head">
          <h3>진행 단계</h3>
          <span>{cfg.steps[Math.min(Math.max(pipeActive, 0), cfg.steps.length - 1)]}</span>
        </div>
        <div className="pipe">
          {cfg.steps.map((name, i) => {
            const isDone = done || i < pipeActive;
            let cls = "pn";
            if (isDone) cls += " done";
            else if (i === pipeActive) cls += failed ? " err" : " cur";
            return (
              <div className={cls} key={name}>
                <span className="pn-dot">
                  {isDone ? "✓" : failed && i === pipeActive ? "!" : i + 1}
                </span>
                {name}
              </div>
            );
          })}
        </div>
      </div>

      {/* 버튼 */}
      <div className="act-row">
        <button
          className={"act-btn" + (runId ? "" : " act-main")}
          onClick={start}
          disabled={starting || running}
        >
          {runId
            ? hasParams
              ? "↺ 같은 입력값으로 다시 실행"
              : "↺ 다시 실행"
            : "▶ 기본 입력값으로 해석 시작"}
        </button>
        {done && (
          <Link to={`/result/${caseId}?run=${runId}`} className="act-btn act-main">
            결과 보기 →
          </Link>
        )}
        <Link to={`/input/${caseId}`} className="act-link">
          입력값 바꾸기
        </Link>
      </div>

      {message && (
        <div className="form-err" style={{ marginTop: 14 }}>
          {message}
        </div>
      )}

      {failed && (
        <div className="form-err" style={{ marginTop: 14 }}>
          해석이 실패했어요. 아래 로그의 마지막 줄을 확인하세요. ANSYS가 남아 있다면 작업
          관리자에서 끄고 다시 실행해 보세요.
          {(isPV || isFatigue) &&
            " 이 코드는 해석 횟수가 '최대 해석 횟수'에 닿으면 결과 없이 끝나니, 값을 늘려 보세요."}
        </div>
      )}

      {/* 플랜지 / 책상 / 압력용기 / TSB / 피로: 끝난 해석 결과 */}
      {!isBeam && info && info.results.length > 0 && (
        <div className="panel">
          <div className="panel-head">
            <h3>해석 결과</h3>
            <span>{info.results.length}개 완료</span>
          </div>
          {info.results.map((line, i) => {
            const r = describeResult(line, evalLines[i], params.stress_limit_MPa ?? 180);
            if (!r)
              return (
                <div key={i} className="rrow fail">
                  <span className="ridx">{i}</span>
                  <div className="rdesign" style={{ gridColumn: "2 / 5" }}>
                    {line.replace("[RESULT] ", "")}
                  </div>
                </div>
              );
            return (
              <div key={i} className={"rrow " + r.status}>
                <span className="ridx">{i}</span>
                <div>
                  <div className="rdesign">{r.design || `해석 ${i}`}</div>
                  <div className="rsub">{r.sub}</div>
                  {r.ratio != null && (
                    <div className="rbar">
                      <i style={{ width: Math.min(r.ratio / 2, 1) * 100 + "%" }} />
                      <b />
                    </div>
                  )}
                </div>
                <div className="rmetric">{r.metric}</div>
                <span className={"rbadge " + r.status}>{r.label}</span>
              </div>
            );
          })}
          <p className="rlegend">
            {isFatigue
              ? "초록 = 합격 · 주황 = 수명은 충분하지만 질량이 허용을 넘음 · 빨강 = 수명 부족"
              : "막대의 가운데 세로선이 허용값이에요. 막대가 선을 넘으면 불합격이에요."}
          </p>
        </div>
      )}

      {/* 외팔보: 해석 요약 */}
      {isBeam && beamRows.length > 0 && (
        <div className="panel">
          <div className="panel-head">
            <h3>해석 요약</h3>
            <span>ANSYS vs 이론</span>
          </div>
          <div className="kv">
            {beamRows.map(([k, v], i) => (
              <div className="kv-item" key={i}>
                <div className="kv-k">{k}</div>
                <div className="kv-v">{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 로그 터미널 */}
      <div className="term">
        <div className="term-bar">
          <i />
          <i />
          <i />
          <span>ANSYS 로그</span>
          {running && <em>● LIVE</em>}
        </div>
        <div className="term-body" ref={logRef}>
          {logLines.length === 0 && <div>시작 버튼을 누르면 로그가 나와요.</div>}
          {logLines.map((l, i) => (
            <div
              key={i}
              className={
                l.startsWith("[RESULT]")
                  ? "ln-res"
                  : l.startsWith("[DONE]") || l.startsWith("Best")
                  ? "ln-ok"
                  : undefined
              }
            >
              {l}
            </div>
          ))}
          {done && <div className="ln-ok">[DONE] 모든 해석이 끝났어요.</div>}
        </div>
      </div>
    </div>
  );
}

function Run() {
  const { caseId } = useParams();
  if (!RUNNABLE.includes(caseId)) {
    return <div className="notice">아직 준비되지 않은 케이스예요.</div>;
  }
  // key를 주면 케이스를 바꿀 때 화면 상태가 새로 만들어져요
  return <RealRun key={caseId} caseId={caseId} />;
}

export default Run;