import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, AlertCircle, CheckCircle, Code } from 'lucide-react';
import { motion } from 'framer-motion';
import { API_URL, getAdminLoginPath } from '../../config.js';

const BASE_TABS = [
  { id: 'hero', label: 'Hero' },
  { id: 'about', label: 'Sobre Mí' },
  { id: 'education', label: 'Formación' },
  { id: 'tech_stack', label: 'Tech Stack' },
  { id: 'projects', label: 'Encabezado Proyectos' },
  { id: 'contact', label: 'Contacto' },
  { id: 'footer', label: 'Footer' },
];

export default function ContentEditor() {
  const navigate = useNavigate();
  const [content, setContent] = useState({});
  const [activeTab, setActiveTab] = useState('hero');
  const [jsonInput, setJsonInput] = useState('{\n  \n}');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [tabs, setTabs] = useState(BASE_TABS);

  const fetchContent = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/cms/content/public`);
      if (res.ok) {
        const data = await res.json();
        setContent(data);

        const newTabs = [...BASE_TABS];
        Object.keys(data).forEach(key => {
          if (!newTabs.find(t => t.id === key)) {
            newTabs.push({ id: key, label: key.charAt(0).toUpperCase() + key.slice(1) });
          }
        });
        setTabs(newTabs);

        if (data.hero?.data) {
          setJsonInput(JSON.stringify(data.hero.data, null, 2));
        }
      }
    } catch (err) {
      console.error('Error fetching content:', err);
    }
  }, []);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setStatus({ type: '', message: '' });
    if (content[tabId]?.data) {
      setJsonInput(JSON.stringify(content[tabId].data, null, 2));
    } else {
      setJsonInput('{\n  \n}');
    }
  };

  const handleSave = async () => {
    let parsedData;
    try {
      parsedData = JSON.parse(jsonInput);
    } catch {
      setStatus({ type: 'error', message: 'JSON Inválido. Por favor revisa la sintaxis.' });
      return;
    }

    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/api/cms/content/${activeTab}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content_json: parsedData })
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        navigate(getAdminLoginPath(), { replace: true });
        return;
      }

      if (res.ok) {
        setStatus({ type: 'success', message: 'Contenido guardado correctamente.' });
        setContent(prev => ({
          ...prev,
          [activeTab]: {
            ...prev[activeTab],
            is_active: prev[activeTab]?.is_active ?? true,
            data: parsedData
          }
        }));
      } else {
        const errData = await res.json().catch(() => ({}));
        setStatus({ type: 'error', message: errData.error || 'Error al guardar en el servidor.' });
      }
    } catch (err) {
      console.error('Error saving content:', err);
      setStatus({ type: 'error', message: 'Error de conexión.' });
    }
  };

  const handleFormat = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonInput(JSON.stringify(parsed, null, 2));
      setStatus({ type: '', message: '' });
    } catch {
      setStatus({ type: 'error', message: 'No se puede formatear: JSON Inválido.' });
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 pb-16 sm:pb-24">
      <header className="mb-4 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-wider">EDITOR DE <span className="text-neon-blue">CONTENIDO</span></h1>
        <p className="text-sm sm:text-base text-gray-400 mt-1 sm:mt-2">Modifica absolutamente todos los textos, habilidades y datos de tu web en formato JSON estructurado.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 lg:gap-8">
        {/* Sidebar Tabs (horizontal pills on mobile/tablet, vertical sidebar on lg+) */}
        <div className="lg:col-span-1 flex flex-row lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0 custom-scrollbar">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => handleSelectTab(tab.id)}
              className={`shrink-0 whitespace-nowrap lg:whitespace-normal lg:w-full text-left px-4 py-2.5 lg:px-5 lg:py-4 rounded-xl text-sm lg:text-base font-bold transition-all ${
                activeTab === tab.id 
                  ? 'bg-neon-blue/20 text-neon-blue border border-neon-blue/50 shadow-[0_0_15px_rgba(0,243,255,0.2)]' 
                  : 'bg-black/40 text-gray-400 hover:bg-white/5 border border-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Editor Area */}
        <div className="lg:col-span-3 min-w-0">
          <motion.div 
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass rounded-2xl border border-white/10 overflow-hidden flex flex-col h-[62dvh] sm:h-[600px] lg:h-[700px]"
          >
            {/* Toolbar */}
            <div className="bg-black/60 border-b border-white/10 px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Code className="text-gray-400 shrink-0" size={18} />
                <h3 className="font-bold text-white text-sm sm:text-base tracking-wider uppercase truncate">{activeTab}.json</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {status.message && (
                  <div className={`flex items-center gap-1.5 text-xs sm:text-sm font-semibold w-full sm:w-auto ${status.type === 'error' ? 'text-red-400' : 'text-green-400'}`}>
                    {status.type === 'error' ? <AlertCircle size={15} className="shrink-0" /> : <CheckCircle size={15} className="shrink-0" />}
                    <span>{status.message}</span>
                  </div>
                )}
                <button 
                  onClick={handleFormat}
                  className="flex-1 sm:flex-none px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-gray-300 bg-white/5 sm:bg-transparent hover:bg-white/10 transition-colors"
                >
                  Formatear
                </button>
                <button 
                  onClick={handleSave}
                  className="flex-1 sm:flex-none px-4 sm:px-6 py-2 rounded-lg text-xs sm:text-sm font-bold bg-neon-blue text-black hover:shadow-[0_0_15px_rgba(0,243,255,0.4)] transition-all flex items-center justify-center gap-2"
                >
                  <Save size={16} /> Guardar
                </button>
              </div>
            </div>

            {/* Textarea */}
            <textarea 
              value={jsonInput}
              onChange={(e) => {
                setJsonInput(e.target.value);
                setStatus({ type: '', message: '' });
              }}
              className="flex-1 w-full bg-[#0d1117] text-[#c9d1d9] p-4 sm:p-6 font-mono text-xs sm:text-sm leading-relaxed outline-none resize-none custom-scrollbar"
              spellCheck="false"
            />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
