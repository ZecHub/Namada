import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './responsive.css'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import GovernanceDashboard from './pages/Home';
import Dashboard from './pages/Dashboard';
import ProtocolGlossary from './pages/ProtocolGlossary';

function RouteTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = pathname === '/learn'
      ? 'ZecHub / Namada — Learn privacy by default'
      : pathname === '/learn/glossary'
        ? 'Namada Protocol Glossary — ZecHub'
      : 'Namada Governance Dashboard';
  }, [pathname]);
  return null;
}


createRoot(document.getElementById('root')!).render(
  <StrictMode>
     <Router>
      <RouteTitle />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/learn" element={<GovernanceDashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/learn/glossary" element={<ProtocolGlossary />} />
      </Routes>
    </Router>
  </StrictMode>,
)
