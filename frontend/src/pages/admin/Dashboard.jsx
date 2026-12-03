import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, Activity } from 'lucide-react';
import { motion } from 'framer-motion';
import { API_URL, getAdminLoginPath } from '../../config.js';

const formatLocalDate = (isoDate) => {
  if (typeof isoDate !== 'string') return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState({ history: [], totalVisits: 0 });
  const [siteStatus, setSiteStatus] = useState('checking'); // checking | online | offline
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchDashboardData = async () => {
      const token = localStorage.getItem('token');
      try {
        const [metricsRes, healthRes] = await Promise.all([
          fetch(`${API_URL}/api/metrics`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(`${API_URL}/api/health`).catch(() => null)
        ]);

        if (!active) return;

        if (metricsRes.status === 401) {
          localStorage.removeItem('token');
          navigate(getAdminLoginPath(), { replace: true });
          return;
        }

        if (metricsRes.ok) {
          const data = await metricsRes.json();
          const formattedHistory = data.history.map(item => ({
            name: formatLocalDate(item.date),
            Visitas: item.visits
          })).reverse();

          setMetrics({ history: formattedHistory, totalVisits: data.totalVisits });
        }

        setSiteStatus(healthRes && healthRes.ok ? 'online' : 'offline');
      } catch (err) {
        console.error('Error fetching metrics:', err);
        if (active) setSiteStatus('offline');
      } finally {
        if (active) setIsLoading(false);
      }
    };

    fetchDashboardData();
    return () => { active = false; };
  }, [navigate]);

  return (
    <div className="space-y-6 sm:space-y-8 relative max-w-6xl mx-auto pb-8">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-wider">MÉTRICAS <span className="text-neon-blue">Y TRÁFICO</span></h1>
        <p className="text-sm sm:text-base text-gray-400 mt-1 sm:mt-2">Visión general del rendimiento de tu portfolio</p>
      </header>

      {/* Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass p-5 sm:p-6 rounded-2xl border border-white/10 flex items-center gap-4 sm:gap-6"
        >
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-neon-blue/10 flex items-center justify-center border border-neon-blue/30 shrink-0">
            <Users size={26} className="text-neon-blue sm:w-8 sm:h-8" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm text-gray-400 font-semibold tracking-widest uppercase mb-1">Visitas Totales</div>
            <div className="text-3xl sm:text-4xl font-black text-white">{metrics.totalVisits}</div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass p-5 sm:p-6 rounded-2xl border border-white/10 flex items-center gap-4 sm:gap-6"
        >
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-neon-purple/10 flex items-center justify-center border border-neon-purple/30 shrink-0">
            <Activity size={26} className="text-neon-purple sm:w-8 sm:h-8" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm text-gray-400 font-semibold tracking-widest uppercase mb-1">Estado del Sitio</div>
            {siteStatus === 'online' ? (
              <div className="text-xl sm:text-2xl font-black text-green-400 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-400 animate-pulse"></span> Online
              </div>
            ) : siteStatus === 'offline' ? (
              <div className="text-xl sm:text-2xl font-black text-red-400 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-400"></span> Offline
              </div>
            ) : (
              <div className="text-xl sm:text-2xl font-black text-gray-400 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-gray-400 animate-pulse"></span> Verificando...
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Chart */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass p-4 sm:p-8 rounded-2xl border border-white/10"
      >
        <h3 className="text-base sm:text-lg font-bold text-white mb-5 sm:mb-8">Tráfico de los últimos 30 días</h3>
        
        <div className="h-64 sm:h-80 md:h-96 w-full">
          {isLoading ? (
            <div className="w-full h-full flex items-center justify-center text-gray-500">Cargando métricas...</div>
          ) : metrics.history.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-gray-500">No hay suficientes datos de tráfico aún.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.history} margin={{ top: 5, right: 8, left: -16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                <XAxis dataKey="name" stroke="#888" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis stroke="#888" tick={{ fill: '#888', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  itemStyle={{ color: '#00f3ff' }}
                />
                <Bar dataKey="Visitas" fill="#00f3ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </motion.div>
    </div>
  );
}
