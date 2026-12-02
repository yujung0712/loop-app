import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import DesignCompare from "../components/DesignCompare";
import Checks from "../components/Checks";
import BeamResult from "../components/BeamResult";
import { API_BASE, CASE_FILES, DEMO, LABELS, adaptCase } from "../adapters";
import { CASE_THEME, CASE_ORDER } from "../data/theme";

const NAMES = {
  pressure_vessel: "압력용기",
  desk: "책상",
  flange: "플랜지",
  beam: "외팔보",
  tsb: "TSB 봉",
  fatigue: "피로",
};

// 막대 색: 초록 = 합격, 주황 = 일부만 부족, 빨강 = 불합격, 회색 = 풀지 못함
const STATUS_COLOR = { ok: "#2e7d32", warn: "#ef6c00", bad: "#c62828" };
const KPI_ICONS = ["🎯", "⚖️", "🔁", "📐"];

function fmt(v) {
  return typeof v === "number" ? String(parseFloat(v.toFixed(4))) : String(v);
}

// 어느 결과인지
function sourceInfo(runId, meta) {
  if (DEMO) return { chip: "데모 버전", sub: "미리 해석해 둔 저장 결과예요", ran: false };
  if (runId) return { chip: "방금 실행", sub: `실행 ${runId}`, ran: true };
  if (meta && meta.source === "last")
    return {
      chip: "마지막 실행 결과",
      sub: `${meta.finished_at} · 실행 ${meta.run_id}`,
      ran: true,
    };
  return { chip: "저장된 기본 결과", sub: "이 케이스는 아직 실행한 적이 없어요", ran: false };
}

function Stepper() {
  return (
    <div className="stepper">
      <div className="stp done">
        <span className="n">✓</span>입력
      </div>
      <span className="stp-line" />
      <div className="stp done">
        <span className="n">✓</span>실행
      </div>
      <span className="stp-line" />
      <div className="stp on">
        <span className="n">3</span>결과
      </div>
    </div>
  );
}

function Hero({ caseId, title, src }) {
  const th = CASE_THEME[caseId] || { icon: "🧩" };
  return (
    <div className="case-hero">
      <div className="case-hero-ico">{th.icon}</div>
      <div>
        <h2>결과 · {title}</h2>
        <p>{src.sub}</p>
      </div>
      <span className="chip-time">{src.chip}</span>
    </div>
  );
}

function Tabs({ current }) {
  return (
    <nav className="tabs">
      {CASE_ORDER.filter((id) => CASE_FILES[id]).map((id) => {
        const t = CASE_THEME[id];
        return (
          <Link
            key={id}
            to={"/result/" + id}
            className={"tab" + (id === current ? " on" : "")}
            style={{ "--tc1": t.c1, "--tc2": t.c2 }}
          >
            {t.icon} {NAMES[id]}
          </Link>
        );
      })}
    </nav>
  );
}

function Result() {
  const { caseId } = useParams();
  const [searchParams] = useSearchParams();
  const runId = searchParams.get("run"); // 있으면 방금 돌린 해석 결과
  const [raw, setRaw] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setRaw(null);
    setError(false);
    const url = runId
      ? `${API_BASE}/api/runs/${runId}/result`
      : CASE_FILES[caseId]?.json;
    if (!url) return;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((json) => setRaw(json))
      .catch(() => setError(true));
  }, [caseId, runId]);

  if (!CASE_FILES[caseId]) return <div className="notice">아직 준비되지 않은 케이스예요.</div>;
  if (error)
    return (
      <div className="form-err">
        결과를 불러오지 못했어요. 서버가 켜져 있는지 확인하세요.
        {runId && " (서버를 다시 켰다면 해석을 다시 실행해야 해요.)"}
      </div>
    );
  if (!raw) return <p style={{ color: "var(--muted)" }}>불러오는 중...</p>;

  const th = CASE_THEME[caseId] || { c1: "#2f5bea", c2: "#7c3aed", icon: "🧩" };
  const vars = { "--c1": th.c1, "--c2": th.c2 };
  const meta = raw._meta;
  const src = sourceInfo(runId, meta);
  const imageUrl = runId
    ? `${API_BASE}/api/runs/${runId}/image`
    : CASE_FILES[caseId].image;

  // 외팔보는 반복 기록이 없는 검증 케이스라서 안쪽 화면이 따로 있어요
  if (caseId === "beam") {
    return (
      <div style={vars}>
        {src.ran && <Stepper />}
        <Hero caseId="beam" title="외팔보 (검증)" src={src} />
        <Tabs current="beam" />
        <div className="beam-legacy">
          <BeamResult raw={raw} imageUrl={imageUrl} runId={runId} />
        </div>
      </div>
    );
  }

  const view = adaptCase(caseId, raw);

  // 케이스마다 다른 단위와 이름 (정해 주지 않으면 응력 기준이에요)
  const unit = view.unit || "MPa";
  const metric = view.metric || "최대응력";
  const limitName = view.limitName || "허용응력";
  const imageTitle = view.imageTitle || "응력 분포 (최종 설계)";
  const digits = view.digits ?? 2;
  const isFatigue = caseId === "fatigue";

  // 풀리지 않은 설계는 막대를 그리지 않아요 (value가 null이면 막대가 없어요)
  const failedIds = view.history.filter((h) => h.failed).map((h) => h.eval);
  const statusOf = (h) => h.status || (h.feasible ? "ok" : "bad");
  const chartData = view.history.map((h) => ({
    eval: h.eval,
    value: h.failed ? null : Number(h.value.toFixed(digits)),
    status: statusOf(h),
  }));

  // 합격, 불합격 개수
  const count = { ok: 0, warn: 0, bad: 0, fail: 0 };
  view.history.forEach((h) => {
    if (h.failed) count.fail += 1;
    else count[statusOf(h)] += 1;
  });
  const names = isFatigue
    ? { ok: "합격", warn: "질량 초과", bad: "수명 부족" }
    : { ok: "합격", warn: "일부 부족", bad: "불합격" };

  // 값 차이가 20배 넘게 크면 세로 축을 로그 눈금으로 바꿔요
  const nums = chartData.map((d) => d.value).filter((v) => v !== null && v > 0);
  const maxV = nums.length > 0 ? Math.max(...nums) : 1;
  const minV = Math.min(...(nums.length > 0 ? nums : [1]), view.limit);
  const useLog = nums.length > 0 && maxV / minV > 20;
  const yDomain = useLog ? [Math.pow(10, Math.floor(Math.log10(minV))), "auto"] : [0, "auto"];

  // 최적 설계 요약 (탐색에서 실제로 바뀐 변수만)
  const varKeys = Object.keys(view.best).filter(
    (k) => new Set(view.history.map((h) => h.design[k])).size > 1
  );
  const summaryKeys = varKeys.length > 0 ? varKeys : Object.keys(view.best);
  const bestText = summaryKeys.map((k) => `${LABELS[k] || k} ${fmt(view.best[k])} mm`).join(" · ");

  return (
    <div style={vars}>
      {src.ran && <Stepper />}
      <Hero caseId={caseId} title={view.title} src={src} />
      <Tabs current={caseId} />

      {/* 판정 */}
      <div className={"verdict " + (view.feasible ? "ok" : "bad")}>
        <div className="verdict-ico">{view.feasible ? "✓" : "✕"}</div>
        <div>
          <div className="verdict-title">
            {view.feasible
              ? "합격한 설계를 찾았어요"
              : "합격한 설계를 찾지 못했어요. 모든 설계가 기준을 만족하지 못했어요"}
          </div>
          <div className="verdict-sub">
            {view.feasible ? "최적 설계" : "기준에 가장 가까웠던 설계"} · {bestText}
          </div>
        </div>
      </div>

      {/* 수치 카드 */}
      <div className="kpis">
        {view.cards.map((c, i) => (
          <div className="kpi" key={c.title} style={{ animationDelay: `${i * 80}ms` }}>
            <div className="kpi-top">
              <span className="kpi-ico">{KPI_ICONS[i % KPI_ICONS.length]}</span>
              {c.title}
            </div>
            <div className="kpi-val">{c.value}</div>
            <div className="kpi-sub">{c.sub}</div>
          </div>
        ))}
      </div>

      {/* 그림 + 설계 비교 */}
      <div className="res-grid">
        <div className="panel imgpanel">
          <div className="panel-head">
            <h3>{imageTitle}</h3>
          </div>
          <img
            src={imageUrl}
            alt={imageTitle}
            onError={(e) => {
              e.target.style.display = "none";
            }}
          />
        </div>
        <div className="panel">
          <DesignCompare initial={view.initial} best={view.best} />
        </div>
      </div>

      {/* 반복 기록 차트 */}
      <div className="panel">
        <div className="panel-head">
          <h3>반복별 {metric}</h3>
          <span>{view.history.length}번 해석</span>
        </div>

        <div className="statrow">
          {["ok", "warn", "bad"].map(
            (k) =>
              count[k] > 0 && (
                <span className="stat" key={k}>
                  <i style={{ background: STATUS_COLOR[k] }} />
                  {names[k]} <b>{count[k]}</b>
                </span>
              )
          )}
          {count.fail > 0 && (
            <span className="stat">
              <i style={{ background: "#98a2b3" }} />
              풀지 못함 <b>{count.fail}</b>
            </span>
          )}
        </div>

        <div style={{ width: "100%", height: 340 }}>
          <ResponsiveContainer>
            <BarChart data={chartData} margin={{ top: 10, right: 20, bottom: 14, left: 6 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6eaf3" />
              <XAxis
                dataKey="eval"
                tickLine={false}
                label={{ value: "해석 번호", position: "insideBottom", offset: -8, fill: "#667085" }}
              />
              <YAxis
                scale={useLog ? "log" : "linear"}
                domain={yDomain}
                allowDataOverflow
                tickLine={false}
                axisLine={false}
                tickFormatter={view.tickFormatter}
                label={{ value: unit, angle: -90, position: "insideLeft", fill: "#667085" }}
              />
              <Tooltip
                cursor={{ fill: "rgba(47,91,234,0.06)" }}
                formatter={(v) => [`${Number(v).toLocaleString()} ${unit}`, metric]}
                labelFormatter={(l) => `해석 번호 ${l}`}
              />
              <ReferenceLine
                y={view.limit}
                stroke="#2e7d32"
                strokeDasharray="6 4"
                strokeWidth={2}
                label={{
                  value: `${limitName} ${Number(view.limit).toLocaleString()} ${unit}`,
                  position: "insideTopRight",
                  fill: "#2e7d32",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="value" radius={[7, 7, 0, 0]} maxBarSize={46}>
                {chartData.map((d) => (
                  <Cell key={d.eval} fill={STATUS_COLOR[d.status]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="legend2">
          <span>
            <i style={{ background: STATUS_COLOR.ok }} />
            {names.ok}
          </span>
          {count.warn > 0 && (
            <span>
              <i style={{ background: STATUS_COLOR.warn }} />
              {isFatigue ? "수명은 충분하지만 질량이 허용을 넘음" : names.warn}
            </span>
          )}
          <span>
            <i style={{ background: STATUS_COLOR.bad }} />
            {names.bad}
          </span>
          <span>
            <i className="dash" />
            {limitName}
          </span>
        </div>
        {useLog && <p className="chart-note">값 차이가 커서 세로 축은 로그 눈금이에요 (눈금 한 칸이 10배).</p>}
        {failedIds.length > 0 && (
          <p className="chart-note warn">
            ! 해석 번호 {failedIds.join(", ")}번은 ANSYS가 풀지 못해서 막대를 그리지 않았어요.
          </p>
        )}
      </div>

      {/* 자동 점검 */}
      <div className="panel">
        <Checks view={view} raw={raw} caseId={caseId} />
      </div>
    </div>
  );
}

export default Result;