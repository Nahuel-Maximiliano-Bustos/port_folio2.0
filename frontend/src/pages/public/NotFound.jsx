import { Link } from 'react-router-dom';
import { Home, AlertTriangle } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-dark-bg text-white flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-neon-purple/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-neon-blue/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="glass-panel p-10 rounded-2xl border border-white/10 max-w-md w-full text-center relative z-10">
        <div className="inline-flex p-4 rounded-full bg-neon-blue/10 border border-neon-blue/30 mb-6">
          <AlertTriangle className="text-neon-blue" size={36} />
        </div>
        <h1 className="text-6xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-purple mb-3">
          404
        </h1>
        <h2 className="text-xl font-bold text-white mb-2">Página no encontrada</h2>
        <p className="text-gray-400 text-sm mb-8">
          La ruta que buscás no existe o fue movida.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-neon-blue to-neon-purple text-white font-semibold hover:shadow-[0_0_20px_rgba(0,243,255,0.4)] transition-all"
        >
          <Home size={18} /> Volver al inicio
        </Link>
      </div>
    </div>
  );
}
