import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './responsive.css'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import GovernanceDashboard from './pages/Home';
import Dashboard from './pages/Dashboard';

function RouteTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = pathname === '/learn'
      ? 'ZecHub / Namada — Learn privacy by default'
      : 'Namada Governance Dashboard';
  }, [pathname]);
  return null;
}

function NotFound() {
  return <main><h1>Page not found</h1><p>The page you requested does not exist.</p><a href="/">Return to dashboard</a></main>;
}


createRoot(document.getElementById('root')!).render(
  <StrictMode>
     <Router>
      <RouteTitle />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/learn" element={<GovernanceDashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  </StrictMode>,
)
