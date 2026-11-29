import { NavLink, Route, Routes, Link, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Library } from './pages/Library.tsx';
import { TrickPage } from './pages/TrickPage.tsx';
import { Controller } from './pages/Controller.tsx';
import { useRCConnected } from './input/rc.ts';

function RCBadge() {
  const rc = useRCConnected();
  return (
    <Link to="/controller" className={`rc-badge ${rc.connected ? 'on' : ''}`} title={rc.name || 'No controller'}>
      <span className="dot" />
      {rc.connected ? (rc.calibrated ? 'Radio connected' : 'Calibrate radio') : 'Connect radio'}
    </Link>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path d="M9 9l14 14M23 9L9 23" />
      </g>
      {[
        [9, 9],
        [23, 9],
        [9, 23],
        [23, 23],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="4.6" fill="none" stroke="var(--accent)" strokeWidth="2" />
      ))}
    </svg>
  );
}

export function App() {
  const location = useLocation();
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <Logo />
          <span>
            FPV<span className="brand-uni">UNI</span>
          </span>
        </Link>
        <nav>
          <NavLink to="/" end>
            Tricks
          </NavLink>
          <NavLink to="/controller">Radio</NavLink>
        </nav>
        <div className="topbar-right">
          <RCBadge />
        </div>
      </header>
      <main>
        <ErrorBoundary key={location.pathname}>
          <Routes>
            <Route path="/" element={<Library />} />
            <Route path="/trick/:id" element={<TrickPage />} />
            <Route path="/controller" element={<Controller />} />
            <Route path="*" element={<Library />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <footer className="footer">
        <span>FPV UNI</span>
        <span className="muted">Learn the inputs here. Then go fly them in the sim.</span>
      </footer>
    </div>
  );
}
