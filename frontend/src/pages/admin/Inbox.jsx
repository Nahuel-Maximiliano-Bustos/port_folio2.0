import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Star, Trash2, Archive, Inbox as InboxIcon, AlertTriangle, RefreshCw, MailOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { API_URL, getAdminLoginPath } from '../../config.js';

export default function Inbox() {
  const navigate = useNavigate();
  const outletContext = useOutletContext();
  const socket = outletContext?.socket || null;

  const [leads, setLeads] = useState([]);
  const [filter, setFilter] = useState('Inbox'); // Inbox, Starred, Archived, Trash
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedLead, setExpandedLead] = useState(null);

  const handleUnauthorized = useCallback((res) => {
    if (res.status === 401) {
      localStorage.removeItem('token');
      navigate(getAdminLoginPath(), { replace: true });
      return true;
    }
    return false;
  }, [navigate]);

  const loadLeads = useCallback(async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/api/leads`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (handleUnauthorized(res)) return;
      if (res.ok) {
        const data = await res.json();
        setLeads(data);
      }
    } catch (err) {
      console.error('Error fetching leads:', err);
    } finally {
      setIsLoading(false);
    }
  }, [handleUnauthorized]);

  const handleRefresh = () => {
    setIsLoading(true);
    loadLeads();
  };

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  // Reuse authenticated socket from AdminLayout (no duplicate WebSocket connection)
  useEffect(() => {
    if (!socket) return;
    const handleNewLead = (lead) => {
      setLeads(prev => (prev.some(l => l.id === lead.id) ? prev : [lead, ...prev]));
    };
    socket.on('new_lead', handleNewLead);
    return () => {
      socket.off('new_lead', handleNewLead);
    };
  }, [socket]);

  const updateLead = async (id, updates) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/api/leads/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(updates)
      });
      if (handleUnauthorized(res)) return;
      if (res.ok) {
        const updatedLead = await res.json();
        setLeads(prev => prev.map(l => l.id === id ? updatedLead : l));
      }
    } catch (err) {
      console.error('Error updating lead:', err);
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedLeads.length === 0) return;

    const promises = selectedLeads.map(id => {
      if (action === 'delete') return updateLead(id, { is_deleted: 1, is_archived: 0 });
      if (action === 'archive') return updateLead(id, { is_archived: 1, is_deleted: 0 });
      if (action === 'star') {
        const lead = leads.find(l => l.id === id);
        if (!lead) return Promise.resolve();
        return updateLead(id, { is_starred: lead.is_starred ? 0 : 1 });
      }
      if (action === 'restore') return updateLead(id, { is_deleted: 0, is_archived: 0 });
      return Promise.resolve();
    });

    await Promise.all(promises);
    setSelectedLeads([]);
  };

  const emptyTrash = async () => {
    if (!window.confirm('¿Vaciar definitivamente todos los mensajes de la papelera?')) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/api/leads/trash`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (handleUnauthorized(res)) return;
      if (res.ok) {
        setLeads(prev => prev.filter(l => l.is_deleted === 0));
        setSelectedLeads([]);
        setExpandedLead(null);
      }
    } catch (err) {
      console.error('Error emptying trash:', err);
    }
  };

  const toggleSelection = (id) => {
    setSelectedLeads(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const filteredLeads = leads.filter(lead => {
    if (filter === 'Trash') return lead.is_deleted === 1;
    if (lead.is_deleted === 1) return false;

    if (filter === 'Starred') return lead.is_starred === 1;
    if (filter === 'Archived') return lead.is_archived === 1;

    // Inbox shows non-archived, non-deleted
    return lead.is_archived === 0;
  });

  const selectAll = () => {
    const currentViewLeads = filteredLeads.map(l => l.id);
    if (selectedLeads.length === currentViewLeads.length && currentViewLeads.length > 0) {
      setSelectedLeads([]); // Deselect all
    } else {
      setSelectedLeads(currentViewLeads);
    }
  };

  const handleLeadClick = (lead) => {
    if (expandedLead === lead.id) {
      setExpandedLead(null);
    } else {
      setExpandedLead(lead.id);
      if (lead.status === 'Nuevo') {
        updateLead(lead.id, { status: 'Contactado' });
      }
    }
  };

  return (
    <div className="flex flex-col h-full min-h-[calc(100dvh-6rem)] md:min-h-0 bg-[#0a0a0a] rounded-2xl border border-white/10 overflow-hidden shadow-2xl relative">
      {/* Top Toolbar */}
      <div className="min-h-[3.5rem] sm:h-16 border-b border-white/10 bg-white/5 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-4">
          <input 
            type="checkbox" 
            className="w-4 h-4 rounded border-gray-600 bg-transparent text-neon-blue focus:ring-neon-blue focus:ring-offset-gray-900 cursor-pointer"
            checked={selectedLeads.length > 0 && selectedLeads.length === filteredLeads.length}
            onChange={selectAll}
            aria-label="Seleccionar todos"
          />
          <button onClick={handleRefresh} className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-colors" title="Actualizar">
            <RefreshCw size={18} className={isLoading ? "animate-spin" : ""} />
          </button>

          <AnimatePresence>
            {selectedLeads.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex items-center gap-1 sm:gap-2 border-l border-white/10 pl-2 sm:pl-4"
              >
                {filter !== 'Trash' && (
                  <>
                    <button onClick={() => handleBulkAction('star')} className="p-2 text-gray-400 hover:text-yellow-400 rounded-full hover:bg-white/10 transition-colors" title="Destacar / Quitar destacado">
                      <Star size={18} />
                    </button>
                    <button onClick={() => handleBulkAction('archive')} className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-colors" title="Archivar">
                      <Archive size={18} />
                    </button>
                    <button onClick={() => handleBulkAction('delete')} className="p-2 text-gray-400 hover:text-red-400 rounded-full hover:bg-white/10 transition-colors" title="Eliminar">
                      <Trash2 size={18} />
                    </button>
                  </>
                )}
                {filter === 'Trash' && (
                  <button onClick={() => handleBulkAction('restore')} className="p-2 text-gray-400 hover:text-green-400 rounded-full hover:bg-white/10 transition-colors" title="Restaurar">
                    <InboxIcon size={18} />
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 ml-auto">
          {filter === 'Trash' && (
            <button onClick={emptyTrash} className="px-3 py-1.5 text-xs sm:text-sm font-bold bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg transition-colors border border-red-500/30">
              Vaciar Papelera
            </button>
          )}
          <span className="text-xs sm:text-sm text-gray-400 font-medium">{filteredLeads.length} mensajes</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row flex-1 overflow-hidden min-h-0">
        {/* Sidebar Categories (horizontal scrollable tabs on mobile, vertical sidebar on md+) */}
        <div className="w-full md:w-52 lg:w-56 border-b md:border-b-0 md:border-r border-white/10 bg-black/20 p-2 sm:p-3 md:p-4 shrink-0 flex flex-row md:flex-col gap-1.5 sm:gap-2 overflow-x-auto md:overflow-y-auto custom-scrollbar">
          <button 
            onClick={() => { setFilter('Inbox'); setSelectedLeads([]); setExpandedLead(null); }}
            className={`flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-2.5 rounded-lg text-sm font-medium transition-all shrink-0 whitespace-nowrap ${filter === 'Inbox' ? 'bg-neon-blue/20 text-neon-blue' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'}`}
          >
            <InboxIcon size={16} /> Bandeja
          </button>
          <button 
            onClick={() => { setFilter('Starred'); setSelectedLeads([]); setExpandedLead(null); }}
            className={`flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-2.5 rounded-lg text-sm font-medium transition-all shrink-0 whitespace-nowrap ${filter === 'Starred' ? 'bg-yellow-400/20 text-yellow-400' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'}`}
          >
            <Star size={16} /> Destacados
          </button>
          <button 
            onClick={() => { setFilter('Archived'); setSelectedLeads([]); setExpandedLead(null); }}
            className={`flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-2.5 rounded-lg text-sm font-medium transition-all shrink-0 whitespace-nowrap ${filter === 'Archived' ? 'bg-white/20 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'}`}
          >
            <Archive size={16} /> Archivados
          </button>
          <button 
            onClick={() => { setFilter('Trash'); setSelectedLeads([]); setExpandedLead(null); }}
            className={`flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-2.5 rounded-lg text-sm font-medium transition-all shrink-0 whitespace-nowrap ${filter === 'Trash' ? 'bg-red-500/20 text-red-400' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'}`}
          >
            <Trash2 size={16} /> Papelera
          </button>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-black/40 relative min-h-[240px]">
          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <RefreshCw className="animate-spin text-neon-blue" size={32} />
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 gap-4">
              <MailOpen size={48} className="opacity-20" />
              <p>Nada por aquí.</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {filteredLeads.map(lead => (
                <div key={lead.id} className="border-b border-white/5 flex flex-col">
                  {/* Row */}
                  <div 
                    onClick={() => handleLeadClick(lead)}
                    className={`flex items-start sm:items-center gap-3 sm:gap-4 px-3 sm:px-6 py-3.5 sm:py-4 transition-all cursor-pointer hover:bg-white/5 group ${lead.status === 'Nuevo' ? 'bg-white/5' : ''} ${selectedLeads.includes(lead.id) ? 'bg-neon-blue/5' : ''}`}
                  >
                    {/* Controls */}
                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 pt-0.5 sm:pt-0">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded border-gray-600 bg-transparent text-neon-blue focus:ring-neon-blue focus:ring-offset-gray-900 cursor-pointer"
                        checked={selectedLeads.includes(lead.id)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleSelection(lead.id)}
                        aria-label={`Seleccionar mensaje de ${lead.full_name}`}
                      />
                      <button onClick={(e) => { e.stopPropagation(); updateLead(lead.id, { is_starred: lead.is_starred ? 0 : 1 }); }} className="text-gray-500 hover:text-yellow-400 transition-colors" aria-label="Destacar">
                        <Star size={18} className={lead.is_starred ? "fill-yellow-400 text-yellow-400" : ""} />
                      </button>
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6 min-w-0">
                      <div className="flex items-center justify-between gap-2 sm:w-44 md:w-48 shrink-0">
                        <span className={`truncate font-medium text-sm sm:text-base ${lead.status === 'Nuevo' ? 'text-white' : 'text-gray-300'}`}>
                          {lead.full_name}
                        </span>
                        <span className="sm:hidden text-[11px] text-gray-500 font-medium shrink-0">
                          {new Date(lead.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <div className="flex-1 flex items-center gap-2 truncate text-xs sm:text-sm min-w-0">
                        {lead.priority === 'Alta' && <AlertTriangle size={14} className="text-red-400 shrink-0" />}
                        <span className={`truncate ${lead.status === 'Nuevo' ? 'text-gray-200 font-medium' : 'text-gray-400'}`}>
                          {lead.subject || 'Sin asunto'} <span className="text-gray-600 mx-1">-</span> <span className="text-gray-500 font-normal">{lead.message}</span>
                        </span>
                      </div>
                    </div>

                    {/* Status Badge + Date (Desktop/Tablet) */}
                    <div className="hidden sm:flex items-center gap-3 shrink-0">
                      <span className={`hidden lg:inline-block text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        lead.status === 'Nuevo'
                          ? 'bg-neon-blue/10 text-neon-blue border-neon-blue/30'
                          : lead.status === 'Cerrado'
                            ? 'bg-green-500/10 text-green-400 border-green-500/30'
                            : 'bg-white/5 text-gray-400 border-white/10'
                      }`}>
                        {lead.status || 'Nuevo'}
                      </span>
                      <div className="w-16 text-right text-xs text-gray-500 font-medium">
                        {new Date(lead.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                  </div>

                  {/* Expanded View */}
                  <AnimatePresence>
                    {expandedLead === lead.id && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden bg-black/50"
                      >
                        <div className="p-4 sm:p-6 md:p-8 sm:ml-6 md:ml-10 border-l-2 border-neon-blue/30 space-y-4 text-sm text-gray-300">
                          <div className="flex flex-col sm:flex-row sm:justify-between items-start gap-3">
                            <div className="min-w-0 w-full sm:w-auto">
                              <h3 className="text-lg sm:text-xl font-bold text-white mb-1 break-words">{lead.subject || 'Sin asunto'}</h3>
                              <p className="text-gray-400 break-all text-xs sm:text-sm">De: <a href={`mailto:${lead.email}`} className="text-neon-blue hover:underline">{lead.full_name} &lt;{lead.email}&gt;</a></p>
                              {lead.phone && <p className="text-gray-400 text-xs sm:text-sm mt-0.5">Tel: {lead.phone}</p>}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
                              <select
                                value={lead.status || 'Nuevo'}
                                onChange={(e) => updateLead(lead.id, { status: e.target.value })}
                                className="flex-1 sm:flex-none bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-neon-blue outline-none"
                                aria-label="Estado del lead"
                              >
                                <option value="Nuevo">Estado: Nuevo</option>
                                <option value="Contactado">Estado: Contactado</option>
                                <option value="Cerrado">Estado: Cerrado</option>
                              </select>
                              <select
                                value={lead.priority || 'Normal'}
                                onChange={(e) => updateLead(lead.id, { priority: e.target.value })}
                                className="flex-1 sm:flex-none bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-neon-blue outline-none"
                                aria-label="Prioridad del lead"
                              >
                                <option value="Baja">Prioridad: Baja</option>
                                <option value="Normal">Prioridad: Normal</option>
                                <option value="Alta">Prioridad: Alta</option>
                              </select>
                              <span className="text-gray-500 text-xs w-full sm:w-auto">{new Date(lead.created_at).toLocaleString()}</span>
                            </div>
                          </div>
                          
                          <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-white/10 whitespace-pre-wrap break-words leading-relaxed">
                            {lead.message}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
