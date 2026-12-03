import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Inbox, FolderKanban, Settings, LogOut, PanelLeftClose, PanelLeftOpen, Eye, FileText, Bell, X, Loader2, Menu } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { API_URL, getAdminLoginPath } from '../config.js';

export default function AdminLayout() {
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [socket, setSocket] = useState(null);
  const toastTimersRef = useRef(new Set());

  // Verify admin session before rendering admin UI
  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('token');

    if (!token) {
      navigate(getAdminLoginPath(), { replace: true });
      return () => { active = false; };
    }

    const verifySession = async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/session`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!active) return;
        if (res.ok) {
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem('token');
          navigate(getAdminLoginPath(), { replace: true });
        }
      } catch {
        if (!active) return;
        localStorage.removeItem('token');
        navigate(getAdminLoginPath(), { replace: true });
      } finally {
        if (active) setIsCheckingAuth(false);
      }
    };

    verifySession();
    return () => { active = false; };
  }, [navigate]);

  // Connect authenticated Socket.IO once session is verified
  useEffect(() => {
    if (!isAuthenticated) return;
    const token = localStorage.getItem('token');
    if (!token) return;

    const timers = toastTimersRef.current;
    const socketInstance = io(API_URL || '/', {
      auth: { token }
    });
    setSocket(socketInstance);

    socketInstance.on('new_lead', (lead) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const newToast = {
        id,
        title: 'Nuevo Mensaje Recibido',
        message: `${lead.full_name} te ha contactado.`
      };

      setToasts(prev => [...prev, newToast]);

      const timer = setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
        timers.delete(timer);
      }, 5000);
      timers.add(timer);
    });

    return () => {
      socketInstance.disconnect();
      setSocket(null);
      timers.forEach(timer => clearTimeout(timer));
      timers.clear();
    };
  }, [isAuthenticated]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate(getAdminLoginPath(), { replace: true });
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const navItems = [
    { to: "/admin", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/admin/inbox", icon: Inbox, label: "CRM Inbox" },
    { to: "/admin/projects", icon: FolderKanban, label: "Proyectos CMS" },
    { to: "/admin/content", icon: FileText, label: "Editor Contenido" },
    { to: "/admin/settings", icon: Settings, label: "Configuración" }
  ];

  if (isCheckingAuth || !isAuthenticated) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-dark-bg text-white font-sans">
        <div className="flex items-center gap-3 text-neon-blue">
          <Loader2 size={24} className="animate-spin" />
          <span className="tracking-wider text-sm uppercase">Verificando sesión...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] bg-dark-bg text-white overflow-hidden font-sans relative">
      {/* Toasts Container */}
      <div className="fixed top-16 md:top-4 left-4 right-4 md:left-auto md:right-4 z-50 flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 50, scale: 0.9 }}
              className="pointer-events-auto bg-black/90 border border-neon-blue/30 p-4 rounded-xl shadow-[0_0_20px_rgba(0,243,255,0.2)] backdrop-blur-md flex items-start gap-3 sm:gap-4 w-full md:w-auto md:min-w-[300px] max-w-md ml-auto"
            >
              <div className="bg-neon-blue/20 p-2 rounded-full text-neon-blue shrink-0">
                <Bell size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-white text-sm">{toast.title}</h4>
                <p className="text-gray-400 text-sm mt-0.5 break-words">{toast.message}</p>
              </div>
              <button onClick={() => removeToast(toast.id)} className="text-gray-500 hover:text-white transition-colors shrink-0">
                <X size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Mobile Top Bar */}
      <header className="md:hidden h-14 bg-[#0a0a0a] border-b border-white/10 px-4 flex items-center justify-between shrink-0 z-30">
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="p-2 -ml-2 text-gray-300 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
          aria-label="Abrir menú de navegación"
        >
          <Menu size={22} />
        </button>
        <h1 className="font-black text-base tracking-wider text-neon-blue">ADMIN PANEL</h1>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 -mr-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
          title="Ver Sitio Vivo"
          aria-label="Ver Sitio Vivo"
        >
          <Eye size={20} />
        </a>
      </header>

      {/* Mobile Drawer Backdrop & Sidebar */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 md:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 w-72 max-w-[82vw] bg-[#0a0a0a] border-r border-white/10 flex flex-col z-50 md:hidden shadow-2xl"
            >
              <div className="h-14 flex items-center justify-between px-5 border-b border-white/10 shrink-0">
                <h1 className="font-black text-lg tracking-wider text-neon-blue">ADMIN PANEL</h1>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
                  aria-label="Cerrar menú"
                >
                  <X size={22} />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1.5 custom-scrollbar">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin'}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3.5 px-4 py-3 rounded-lg transition-all duration-200 ${
                        isActive
                          ? 'bg-neon-blue/10 text-neon-blue font-semibold shadow-[inset_4px_0_0_0_#00f3ff]'
                          : 'text-gray-400 hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    <item.icon size={20} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="p-3 border-t border-white/10 space-y-1.5 shrink-0">
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3.5 px-4 py-3 text-gray-400 hover:bg-white/5 hover:text-white rounded-lg transition-colors"
                >
                  <Eye size={20} />
                  <span>Ver Sitio Vivo</span>
                </a>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-3.5 px-4 py-3 text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                >
                  <LogOut size={20} />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside 
        className={`hidden md:flex ${isCollapsed ? 'w-20' : 'w-64'} transition-all duration-300 bg-[#0a0a0a] border-r border-white/10 flex-col z-40 shrink-0`}
      >
        <div className="h-20 flex items-center justify-between px-6 border-b border-white/10 shrink-0">
          {!isCollapsed && <h1 className="font-black text-xl tracking-wider text-neon-blue">ADMIN PANEL</h1>}
          <button onClick={() => setIsCollapsed(!isCollapsed)} className="text-gray-400 hover:text-white transition-colors" aria-label="Alternar barra lateral">
            {isCollapsed ? <PanelLeftOpen size={24} className="mx-auto" /> : <PanelLeftClose size={24} />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-2 custom-scrollbar">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin'}
              className={({ isActive }) => 
                `flex items-center gap-4 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive 
                    ? 'bg-neon-blue/10 text-neon-blue font-semibold shadow-[inset_4px_0_0_0_#00f3ff]' 
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`
              }
              title={isCollapsed ? item.label : undefined}
            >
              <item.icon size={22} className={isCollapsed ? "mx-auto" : ""} />
              {!isCollapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 shrink-0">
          <a 
            href="/" 
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 px-4 py-3 text-gray-400 hover:bg-white/5 hover:text-white rounded-lg transition-colors"
            title={isCollapsed ? "Ver Sitio" : undefined}
          >
            <Eye size={22} className={isCollapsed ? "mx-auto" : ""} />
            {!isCollapsed && <span>Ver Sitio Vivo</span>}
          </a>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-4 py-3 text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
            title={isCollapsed ? "Cerrar Sesión" : undefined}
          >
            <LogOut size={22} className={isCollapsed ? "mx-auto" : ""} />
            {!isCollapsed && <span>Cerrar Sesión</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-black/40 relative z-0">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 custom-scrollbar relative">
          <Outlet context={{ socket }} />
        </div>
      </main>
    </div>
  );
}
