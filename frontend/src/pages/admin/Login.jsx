import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { motion } from 'framer-motion';
import { API_URL } from '../../config.js';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  // Redirect to admin if already authenticated
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    let active = true;
    fetch(`${API_URL}/api/auth/session`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => {
        if (active && res.ok) navigate('/admin/', { replace: true });
      })
      .catch(() => {});
    return () => { active = false; };
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.token) {
        localStorage.setItem('token', data.token);
        navigate('/admin/', { replace: true });
      } else {
        setError(data.error || 'Credenciales inválidas');
      }
    } catch {
      setError('Error de conexión al servidor');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-dark-bg flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-neon-purple/10 rounded-full blur-[150px] mix-blend-screen pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-neon-blue/10 rounded-full blur-[150px] mix-blend-screen pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel p-6 sm:p-8 rounded-2xl w-full max-w-md relative z-10 border border-white/10"
      >
        <div className="flex justify-center mb-8">
          <div className="p-4 bg-white/5 rounded-full border border-neon-purple/30">
            <Lock className="text-neon-purple" size={32} />
          </div>
        </div>
        
        <h2 className="text-2xl font-bold text-center mb-8 tracking-wider">ACCESO <span className="text-neon-purple">RESTRINGIDO</span></h2>
        
        <form onSubmit={handleLogin} className="space-y-6">
          {error && <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded text-sm text-center">{error}</div>}
          
          <div>
            <label htmlFor="admin-email" className="block text-xs uppercase tracking-widest text-gray-400 mb-2">Email</label>
            <input 
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-neon-purple text-white transition-colors"
              required
              disabled={isSubmitting}
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="block text-xs uppercase tracking-widest text-gray-400 mb-2">Contraseña</label>
            <input 
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-neon-purple text-white transition-colors"
              required
              disabled={isSubmitting}
            />
          </div>
          <button 
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-lg bg-neon-purple text-white font-bold tracking-widest hover:bg-opacity-80 hover:shadow-[0_0_15px_rgba(188,19,254,0.4)] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'VERIFICANDO...' : 'INICIAR SESIÓN'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
