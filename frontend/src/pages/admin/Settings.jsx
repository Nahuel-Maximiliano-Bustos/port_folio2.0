import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellOff, Clock, Save, CheckCircle, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { API_URL, getAdminLoginPath } from '../../config.js';

const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

export default function Settings() {
  const navigate = useNavigate();
  const [isPushEnabled, setIsPushEnabled] = useState(false);
  const [quietHoursStart, setQuietHoursStart] = useState('23:00');
  const [quietHoursEnd, setQuietHoursEnd] = useState('08:00');
  const [pushStatus, setPushStatus] = useState({ type: '', message: '' });
  const [hoursStatus, setHoursStatus] = useState({ type: '', message: '' });

  const handleUnauthorized = useCallback((res) => {
    if (res.status === 401) {
      localStorage.removeItem('token');
      navigate(getAdminLoginPath(), { replace: true });
      return true;
    }
    return false;
  }, [navigate]);

  const fetchSettings = useCallback(async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/api/settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (handleUnauthorized(res)) return;
      if (res.ok) {
        const data = await res.json();
        if (data.quiet_hours_start) setQuietHoursStart(data.quiet_hours_start);
        if (data.quiet_hours_end) setQuietHoursEnd(data.quiet_hours_end);
      }
    } catch (err) {
      console.error('Error fetching settings', err);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    // Check push subscription status
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      navigator.serviceWorker.ready
        .then(registration => registration.pushManager.getSubscription())
        .then(subscription => setIsPushEnabled(subscription !== null))
        .catch(() => {});
    }

    fetchSettings();
  }, [fetchSettings]);

  const saveSettings = async () => {
    setHoursStatus({ type: '', message: '' });
    const token = localStorage.getItem('token');
    try {
      const [resStart, resEnd] = await Promise.all([
        fetch(`${API_URL}/api/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ key: 'quiet_hours_start', value: quietHoursStart })
        }),
        fetch(`${API_URL}/api/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ key: 'quiet_hours_end', value: quietHoursEnd })
        })
      ]);

      if (handleUnauthorized(resStart) || handleUnauthorized(resEnd)) return;

      if (resStart.ok && resEnd.ok) {
        setHoursStatus({ type: 'success', message: 'Horarios guardados correctamente.' });
      } else {
        setHoursStatus({ type: 'error', message: 'No se pudieron guardar los horarios.' });
      }
    } catch (err) {
      console.error('Error saving settings', err);
      setHoursStatus({ type: 'error', message: 'Error de conexión al guardar.' });
    }
  };

  const togglePushNotifications = async () => {
    setPushStatus({ type: '', message: '' });

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setPushStatus({ type: 'error', message: 'Las notificaciones Push no están soportadas en este navegador.' });
      return;
    }

    const token = localStorage.getItem('token');

    try {
      const registration = await navigator.serviceWorker.ready;

      if (isPushEnabled) {
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          const endpoint = subscription.endpoint;
          await subscription.unsubscribe();
          await fetch(`${API_URL}/api/push/unsubscribe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ endpoint })
          }).catch(() => {});
        }
        setIsPushEnabled(false);
        setPushStatus({ type: 'success', message: 'Notificaciones desactivadas.' });
      } else {
        const vapidRes = await fetch(`${API_URL}/api/push/vapidPublicKey`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (handleUnauthorized(vapidRes)) return;

        const vapidData = await vapidRes.json().catch(() => ({}));
        if (!vapidRes.ok || !vapidData.publicKey) {
          setPushStatus({
            type: 'error',
            message: vapidData.error || 'El servidor no tiene configuradas las claves VAPID para Push.'
          });
          return;
        }

        const convertedVapidKey = urlBase64ToUint8Array(vapidData.publicKey);
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: convertedVapidKey
        });

        const subRes = await fetch(`${API_URL}/api/push/subscribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(subscription)
        });
        if (handleUnauthorized(subRes)) return;

        if (!subRes.ok) {
          await subscription.unsubscribe().catch(() => {});
          setPushStatus({ type: 'error', message: 'Error al registrar la suscripción en el servidor.' });
          return;
        }

        setIsPushEnabled(true);
        setPushStatus({ type: 'success', message: 'Notificaciones Push activadas correctamente.' });
      }
    } catch (error) {
      console.error('Error toggling push notifications:', error);
      setPushStatus({
        type: 'error',
        message: 'Error al configurar notificaciones Push. Verifica los permisos del navegador.'
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-8">
      <header className="mb-4 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-wider">CONFIGURACIÓN <span className="text-neon-blue">SISTEMA</span></h1>
        <p className="text-sm sm:text-base text-gray-400 mt-1 sm:mt-2">Administra tus preferencias de notificaciones y cuenta.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
        {/* Notificaciones Push */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass p-5 sm:p-8 rounded-2xl border border-white/10 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-neon-blue/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
          
          <div className="flex items-center gap-4 mb-6">
            <div className={`p-3 rounded-xl ${isPushEnabled ? 'bg-neon-blue/20 text-neon-blue' : 'bg-gray-800 text-gray-400'}`}>
              {isPushEnabled ? <Bell size={24} /> : <BellOff size={24} />}
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Notificaciones Push</h3>
              <p className="text-sm text-gray-400">Recibe avisos nativos en tu escritorio.</p>
            </div>
          </div>

          <p className="text-sm text-gray-300 mb-6 leading-relaxed">
            Las notificaciones Push permiten que tu PC/Mac te avise instantáneamente cuando recibes un nuevo Lead, incluso si el panel de control está cerrado.
          </p>

          {pushStatus.message && (
            <div className={`mb-4 p-3 rounded-lg text-xs flex items-center gap-2 border ${
              pushStatus.type === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-400'
                : 'bg-green-500/10 border-green-500/30 text-green-400'
            }`}>
              {pushStatus.type === 'error' ? <AlertCircle size={16} className="shrink-0" /> : <CheckCircle size={16} className="shrink-0" />}
              <span>{pushStatus.message}</span>
            </div>
          )}

          <button 
            onClick={togglePushNotifications}
            className={`w-full py-3 rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
              isPushEnabled 
                ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30' 
                : 'bg-neon-blue text-black shadow-[0_0_20px_rgba(0,243,255,0.3)] hover:shadow-[0_0_30px_rgba(0,243,255,0.5)] hover:scale-[1.02]'
            }`}
          >
            {isPushEnabled ? 'Desactivar Notificaciones' : 'Activar Notificaciones Nativas'}
          </button>
        </motion.div>

        {/* Horas de Silencio */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass p-5 sm:p-8 rounded-2xl border border-white/10">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 rounded-xl bg-neon-purple/20 text-neon-purple">
              <Clock size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Horas de Silencio</h3>
              <p className="text-sm text-gray-400">Pausa las notificaciones para dormir.</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Inicio (Quiet Hours)</label>
              <input 
                type="time" 
                value={quietHoursStart}
                onChange={(e) => setQuietHoursStart(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-neon-purple transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Fin (Quiet Hours)</label>
              <input 
                type="time" 
                value={quietHoursEnd}
                onChange={(e) => setQuietHoursEnd(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-neon-purple transition-colors"
              />
            </div>

            {hoursStatus.message && (
              <div className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
                hoursStatus.type === 'error'
                  ? 'bg-red-500/10 border-red-500/30 text-red-400'
                  : 'bg-green-500/10 border-green-500/30 text-green-400'
              }`}>
                {hoursStatus.type === 'error' ? <AlertCircle size={16} className="shrink-0" /> : <CheckCircle size={16} className="shrink-0" />}
                <span>{hoursStatus.message}</span>
              </div>
            )}

            <button 
              onClick={saveSettings}
              className="w-full py-3 rounded-lg font-bold bg-white/5 text-white border border-white/10 hover:bg-white/10 transition-colors flex items-center justify-center gap-2 mt-4"
            >
              <Save size={18} /> Guardar Horarios
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
