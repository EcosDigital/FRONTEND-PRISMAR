import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  UserPlusIcon,
  UserIcon,
  CheckIcon,
  TrashIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import { TicketResponse, ColaboradorItem, AsignadoResponse } from '../types';
import { asignarColaboradoresApi, removerColaboradorApi, asignadosTicketApi } from '../api';

interface Props {
  isOpen: boolean;
  ticket: TicketResponse | null;
  colaboradores: ColaboradorItem[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

const AsignarTicketModal: React.FC<Props> = ({
  isOpen,
  ticket,
  colaboradores,
  onClose,
  onSuccess,
  onError,
}) => {
  const [asignados, setAsignados]           = useState<AsignadoResponse[]>([]);
  const [seleccionados, setSeleccionados]   = useState<number[]>([]);
  const [tarea, setTarea]                   = useState('');
  const [loading, setLoading]               = useState(false);
  const [loadingRemove, setLoadingRemove]   = useState<number | null>(null);
  const [error, setError]                   = useState('');

  // Colaboradores que NO están asignados todavía
  const disponibles = colaboradores.filter(
    c => !asignados.some(a => a.id_colaborador === c.id)
  );

  // ─── Cargar asignados actuales al abrir ────────────────────────────────────
  useEffect(() => {
    if (!isOpen || !ticket) return;
    setSeleccionados([]);
    setTarea('');
    setError('');
    asignadosTicketApi(ticket.id)
      .then(r => setAsignados(r.data ?? []))
      .catch(() => setAsignados([]));
  }, [isOpen, ticket?.id]);

  // ─── Bloquear scroll del body ──────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  const toggleSeleccion = (id: number) => {
    setSeleccionados(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
    setError('');
  };

  // ─── Asignar colaboradores seleccionados ───────────────────────────────────
  const handleAsignar = async () => {
    if (seleccionados.length === 0) {
      setError('Selecciona al menos un colaborador');
      return;
    }
    if (!ticket) return;
    setLoading(true);
    try {
      await asignarColaboradoresApi(ticket.id, {
        id_colaboradores: seleccionados,
        tarea: tarea.trim() || undefined,
      });
      // Recargar la lista de asignados
      const r = await asignadosTicketApi(ticket.id);
      setAsignados(r.data ?? []);
      setSeleccionados([]);
      setTarea('');
      onSuccess(`Colaborador${seleccionados.length > 1 ? 'es' : ''} asignado${seleccionados.length > 1 ? 's' : ''} exitosamente`);
    } catch (e: any) {
      onError(e?.response?.data?.error ?? 'Error al asignar');
    } finally {
      setLoading(false);
    }
  };

  // ─── Remover colaborador asignado ──────────────────────────────────────────
  const handleRemover = async (asignado: AsignadoResponse) => {
    if (!ticket) return;
    setLoadingRemove(asignado.id_colaborador);
    try {
      await removerColaboradorApi(ticket.id, asignado.id_colaborador);
      setAsignados(prev => prev.filter(a => a.id_colaborador !== asignado.id_colaborador));
    } catch (e: any) {
      onError(e?.response?.data?.error ?? 'Error al remover colaborador');
    } finally {
      setLoadingRemove(null);
    }
  };

  if (!ticket) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 overflow-y-auto"
            style={{ padding: 'max(24px, env(safe-area-inset-top)) 16px 24px' }}
            onClick={onClose}
          >
            <div className="flex min-h-full items-center justify-center">
              <motion.div
                key="modal"
                initial={{ opacity: 0, scale: 0.95, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 16 }}
                transition={{ type: 'spring', damping: 26, stiffness: 300 }}
                onClick={e => e.stopPropagation()}
                className="relative w-full max-w-lg bg-white dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
                style={{ maxHeight: 'calc(100dvh - 48px)' }}
              >

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
                      <UserPlusIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Asignar caso</h2>
                      <p className="text-xs text-gray-400 dark:text-gray-500 truncate max-w-[240px]">
                        #{String(ticket.id).padStart(5, '0')} · {ticket.titulo}
                      </p>
                    </div>
                  </div>
                  {/* Botón cerrar — visible con borde y contraste */}
                  <button
                    onClick={onClose}
                    aria-label="Cerrar"
                    className="flex items-center justify-center w-9 h-9 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 hover:border-red-200 dark:hover:border-red-800 transition-all duration-150 shadow-sm flex-shrink-0"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

                  {/* Colaboradores asignados actualmente */}
                  {asignados.length > 0 && (
                    <div>
                      <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">
                        Asignados actualmente
                      </p>
                      <div className="space-y-2">
                        {asignados.map(a => (
                          <div key={a.id_colaborador}
                            className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                                <UserIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-gray-700 dark:text-gray-200 truncate">{a.nombre}</p>
                                {a.tarea && (
                                  <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate">{a.tarea}</p>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => handleRemover(a)}
                              disabled={loadingRemove === a.id_colaborador}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50 flex-shrink-0"
                              title="Remover asignación"
                            >
                              {loadingRemove === a.id_colaborador
                                ? <span className="w-3.5 h-3.5 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin block" />
                                : <TrashIcon className="w-3.5 h-3.5" />
                              }
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Seleccionar nuevos colaboradores */}
                  {disponibles.length > 0 ? (
                    <div>
                      <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">
                        Agregar colaboradores
                      </p>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {disponibles.map(c => {
                          const sel = seleccionados.includes(c.id);
                          return (
                            <button key={c.id}
                              type="button"
                              onClick={() => toggleSeleccion(c.id)}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all duration-150 ${
                                sel
                                  ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-900/20'
                                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
                              }`}
                            >
                              <div className={`w-5 h-5 rounded-md border-[1.5px] flex items-center justify-center flex-shrink-0 transition-colors ${
                                sel
                                  ? 'border-emerald-500 bg-emerald-500'
                                  : 'border-gray-300 dark:border-gray-600'
                              }`}>
                                {sel && <CheckIcon className="w-3 h-3 text-white" />}
                              </div>
                              <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                                <UserIcon className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
                              </div>
                              <span className="text-xs font-medium text-gray-700 dark:text-gray-200 truncate">
                                {c.nombre}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Tarea opcional */}
                      {seleccionados.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="mt-4 space-y-1.5 overflow-hidden"
                        >
                          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                            Tarea o instrucción <span className="text-gray-400 font-normal">(opcional)</span>
                          </label>
                          <textarea
                            rows={2}
                            value={tarea}
                            onChange={e => setTarea(e.target.value)}
                            placeholder="Ej: Revisar los logs del servidor y confirmar el error reportado..."
                            className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-y transition-colors"
                            style={{ minHeight: '56px' }}
                          />
                        </motion.div>
                      )}

                      {/* Error */}
                      <AnimatePresence>
                        {error && (
                          <motion.p
                            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                            className="text-xs text-red-500 flex items-center gap-1 mt-2">
                            <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" /> {error}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <div className="text-center py-6 text-xs text-gray-400 dark:text-gray-500">
                      Todos los colaboradores disponibles ya están asignados a este ticket.
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 flex items-center justify-between gap-3 flex-shrink-0">
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {seleccionados.length > 0
                      ? `${seleccionados.length} colaborador${seleccionados.length > 1 ? 'es' : ''} seleccionado${seleccionados.length > 1 ? 's' : ''}`
                      : `${asignados.length} asignado${asignados.length !== 1 ? 's' : ''} actualmente`
                    }
                  </p>
                  <div className="flex items-center gap-2">
                    <button onClick={onClose}
                      className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                      Cerrar
                    </button>
                    {seleccionados.length > 0 && (
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={handleAsignar}
                        disabled={loading}
                        className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-2"
                      >
                        {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                        {loading ? 'Asignando...' : `Asignar${seleccionados.length > 1 ? ` (${seleccionados.length})` : ''}`}
                      </motion.button>
                    )}
                  </div>
                </div>

              </motion.div>
            </div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default AsignarTicketModal;