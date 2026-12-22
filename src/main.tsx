import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './responsive.css'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import GovernanceDashboard from './pages/Home';
import Dashboard from './pages/Dashboard';
import CliCommandBuilder from './pages/CliCommandBuilder';

function RouteTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = pathname === '/learn'
      ? 'ZecHub / Namada — Learn privacy by default'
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
        <Route path="/tools/cli-builder" element={<CliCommandBuilder />} />
      </Routes>
    </Router>
  </StrictMode>,
)
