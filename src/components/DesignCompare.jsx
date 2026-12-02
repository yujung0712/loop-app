import { LABELS } from "../adapters";

function fmt(v) {
  return typeof v === "number" ? String(parseFloat(v.toFixed(4))) : String(v);
}

function delta(a, b) {
  if (typeof a !== "number" || typeof b !== "number" || a === 0) return null;
  const pct = ((b - a) / a) * 100;
  return `${pct > 0 ? "▲" : "▼"} ${Math.abs(pct).toFixed(1)}%`;
}

function DesignCompare({ initial, best }) {
  const keys = Object.keys(best);
  const changed = keys.filter((k) => initial[k] !== best[k]);
  const same = keys.filter((k) => initial[k] === best[k]);

  return (
    <div>
      <div className="panel-head">
        <h3>처음 → 최종 설계</h3>
        <span>{changed.length > 0 ? `${changed.length}개 변경` : "변경 없음"}</span>
      </div>

      {changed.length === 0 ? (
        <div className="dc-same">처음 설계가 가장 좋았어요. 바뀐 값이 없어요.</div>
      ) : (
        <div className="dc-grid">
          {changed.map((k) => {
            const d = delta(initial[k], best[k]);
            return (
              <div className="dc-card chg" key={k}>
                <div className="dc-label">{LABELS[k] || k}</div>
                <div className="dc-vals">
                  <span className="dc-old">{fmt(initial[k])}</span>
                  <span className="dc-arrow">→</span>
                  <span className="dc-new">{fmt(best[k])}</span>
                  <span className="dc-unit">mm</span>
                  {d && <span className="dc-delta">{d}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {same.length > 0 && (
        <div className="dc-fixed">
          <span>바뀌지 않은 값</span>
          {same.map((k) => (
            <span className="pchip" key={k}>
              {LABELS[k] || k} <b>{fmt(best[k])} mm</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default DesignCompare;