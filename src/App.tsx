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
    // two stick gimbals: left stick low (throttle), right stick pushed up-right
    <svg viewBox="0 0 40 22" width="38" height="21" aria-hidden>
      <circle cx="10" cy="11" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="30" cy="11" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="10" cy="15" r="3" fill="var(--accent)" />
      <circle cx="33" cy="8" r="3" fill="var(--accent)" />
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
            STICK<span className="brand-accent">CRAFT</span>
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
        <span>STICKCRAFT</span>
        <span className="muted">Learn the inputs here. Then go fly them in the sim.</span>
      </footer>
    </div>
  );
}
