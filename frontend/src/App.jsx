import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import Home from './pages/public/Home';
import PageTracker from './components/PageTracker';
import PwaHeadManager from './components/PwaHeadManager';
import { PortfolioProvider } from './context/PortfolioContext';

// Code-split admin panel, login, and 404 routes so public homepage stays fast & lightweight
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const Login = lazy(() => import('./pages/admin/Login'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Inbox = lazy(() => import('./pages/admin/Inbox'));
const ProjectsCMS = lazy(() => import('./pages/admin/ProjectsCMS'));
const ContentEditor = lazy(() => import('./pages/admin/ContentEditor'));
const Settings = lazy(() => import('./pages/admin/Settings'));
const NotFound = lazy(() => import('./pages/public/NotFound'));

const RouteFallback = () => (
  <div className="min-h-screen bg-dark-bg flex items-center justify-center text-neon-blue text-sm tracking-widest uppercase">
    Cargando...
  </div>
);

function App() {
  return (
    <PortfolioProvider>
      <Router>
        <PwaHeadManager />
        <PageTracker />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<PublicLayout />}>
              <Route index element={<Home />} />
            </Route>

            {/* Standalone-scoped login alias (keeps Admin PWA inside /admin/ scope) */}
            <Route path="/admin/login" element={<Login />} />

            {/* Admin Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="inbox" element={<Inbox />} />
              <Route path="projects" element={<ProjectsCMS />} />
              <Route path="content" element={<ContentEditor />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            
            {/* Login is separate from AdminLayout to avoid sidebar/header */}
            <Route path="/login" element={<Login />} />

            {/* 404 Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Router>
    </PortfolioProvider>
  );
}

export default App;
