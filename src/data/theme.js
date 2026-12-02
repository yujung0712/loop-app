// 케이스마다 다른 색, 그림, 예상 시간
export const CASE_ORDER = ["pressure_vessel", "desk", "flange", "beam", "tsb", "fatigue"];

export const CASE_THEME = {
  beam: { c1: "#0ea5e9", c2: "#2563eb", icon: "📏", time: "약 1분" },
  pressure_vessel: { c1: "#f97316", c2: "#dc2626", icon: "🛢️", time: "약 10분" },
  flange: { c1: "#14b8a6", c2: "#0f766e", icon: "🔩", time: "약 2분" },
  desk: { c1: "#d97706", c2: "#92400e", icon: "🪑", time: "약 3분" },
  tsb: { c1: "#6366f1", c2: "#4338ca", icon: "🏗️", time: "약 3분" },
  fatigue: { c1: "#ec4899", c2: "#be185d", icon: "🕳️", time: "약 5분" },
};