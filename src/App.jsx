import { BrowserRouter, Routes, Route, Link, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import Input from "./pages/Input";
import Run from "./pages/Run";
import Result from "./pages/Result";
import { DEMO } from "./adapters";

function App() {
  return (
    <BrowserRouter>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">↻</span>
            <span>LOOP</span>
            <span className="brand-sub">구조해석 자동화</span>
          </Link>
          {DEMO && <span className="chip-demo">데모 버전</span>}
        </div>
      </header>
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          {/* 데모 버전에서는 입력과 실행 화면 대신 홈으로 보내요 */}
          <Route
            path="/input/:caseId"
            element={DEMO ? <Navigate to="/" replace /> : <Input />}
          />
          <Route
            path="/run/:caseId"
            element={DEMO ? <Navigate to="/" replace /> : <Run />}
          />
          <Route path="/result/:caseId" element={<Result />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;