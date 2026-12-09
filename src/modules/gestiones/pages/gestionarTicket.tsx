import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  CalendarIcon,
  TagIcon,
  GlobeAltIcon,
  ChatBubbleLeftEllipsisIcon,
  CheckCircleIcon,
  PaperAirplaneIcon,
  ClockIcon,
  InformationCircleIcon,
  ExclamationCircleIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import { TicketResponse, RefItem, GestionResponse } from '../types';
import { estadosTicketApi } from '../api';

export type { GestionResponse as GestionItem };

interface Props {
  ticket: TicketResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onGuardarGestion: (ticketId: number, comentario: string, idEstado: number) => Promise<void>;
  gestiones?: GestionResponse[];
}

// ─── Hook: auto-resize del textarea ──────────────────────────────────────────
function useAutoResize(value: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    // Crecer hasta 200px, luego scroll interno
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);
  return ref;
}

const MAX_CHARS = 2000;

// ─── Componente principal ─────────────────────────────────────────────────────

const GestionarTicketModal: React.FC<Props> = ({
  ticket,
  isOpen,
  onClose,
  onGuardarGestion,
  gestiones = [],
}) => {
  const [estados, setEstados]       = useState<RefItem[]>([]);
  const [comentario, setComentario] = useState('');
  const [idEstado, setIdEstado]     = useState<number>(0);
  const [guardando, setGuardando]   = useState(false);
  const [error, setError]           = useState('');
  const timelineEndRef              = useRef<HTMLDivElement>(null);
  const textareaRef                 = useAutoResize(comentario);

  // Clave para persistencia temporal del borrador en sessionStorage
  const draftKey = ticket ? `gestion-draft-${ticket.id}` : null;

  // ─── Al abrir ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen || !ticket) return;
    setError('');
    setIdEstado(ticket.id_estado);

    // Restaurar borrador si existe
    if (draftKey) {
      const saved = sessionStorage.getItem(draftKey);
      setComentario(saved ?? '');
    } else {
      setComentario('');
    }

    estadosTicketApi()
      .then(r => setEstados(r.data ?? []))
      .catch(() => {});
  }, [isOpen, ticket?.id]);

  // ─── FIX: Bloquear scroll del body con cleanup robusto ─────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // ─── Auto-scroll al final del timeline ────────────────────────────────────
  // FIX: usa requestAnimationFrame en lugar de setTimeout hardcodeado
  useEffect(() => {
    if (!isOpen || gestiones.length === 0) return;
    const raf = requestAnimationFrame(() => {
      timelineEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    return () => cancelAnimationFrame(raf);
  }, [gestiones.length, isOpen]);

  const estadoActual = estados.find(e => e.id === idEstado);

  // ─── Cambio de comentario con persistencia en sessionStorage ──────────────
  const handleComentarioChange = useCallback((val: string) => {
    if (val.length > MAX_CHARS) return;
    setComentario(val);
    setError('');
    if (draftKey) {
      val ? sessionStorage.setItem(draftKey, val) : sessionStorage.removeItem(draftKey);
    }
  }, [draftKey]);

  // ─── Guardar gestión ───────────────────────────────────────────────────────
  const handleGuardar = async () => {
    if (!comentario.trim()) {
      setError('El comentario es obligatorio para registrar una gestión');
      return;
    }
    if (!idEstado) {
      setError('Debes seleccionar un estado para continuar');
      return;
    }
    if (!ticket) return;
    setError('');
    setGuardando(true);
    try {
      await onGuardarGestion(ticket.id, comentario.trim(), idEstado);
      setComentario('');
      if (draftKey) sessionStorage.removeItem(draftKey);
    } catch (e: any) {
      setError(e?.message ?? 'Error al guardar la gestión');
    } finally {
      setGuardando(false);
    }
  };

  // ─── FIX: Confirmar cierre si hay borrador no guardado ─────────────────────
  const handleClose = useCallback(() => {
    if (comentario.trim()) {
      if (!window.confirm('¿Cerrar sin guardar el comentario?')) return;
      if (draftKey) sessionStorage.removeItem(draftKey);
    }
    onClose();
  }, [comentario, draftKey, onClose]);

  if (!ticket) return null;

  const charsRestantes = MAX_CHARS - comentario.length;
  const charsWarning   = charsRestantes < 100;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          />

          {/* Contenedor: fixed, el modal arranca siempre desde 64px del top */}
          <div
            className="fixed inset-0 z-50 flex justify-center overflow-y-auto"
            style={{ paddingTop: '64px', paddingLeft: '16px', paddingRight: '16px', paddingBottom: '24px' }}
            onClick={handleClose}
          >
            <motion.div
              key="modal"
              initial={{ opacity: 0, scale: 0.96, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -8 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="relative w-full max-w-5xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col self-start"
              style={{ height: 'calc(100vh - 88px)', maxHeight: '860px', minHeight: '480px' }}
            >

                {/* ── Header ───────────────────────────────────────────────── */}
                <div className="flex-shrink-0 px-6 py-5 border-b border-gray-100 dark:border-gray-800">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span className="font-mono text-[11px] font-bold text-gray-400 dark:text-gray-500 tracking-widest bg-gray-50 dark:bg-gray-800 px-2 py-0.5 rounded-md border border-gray-200 dark:border-gray-700">
                          #{String(ticket.id).padStart(5, '0')}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{ backgroundColor: ticket.color_nivel + '20', color: ticket.color_nivel }}>
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: ticket.color_nivel }} />
                          {ticket.nivel}
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{ backgroundColor: ticket.color_estado + '20', color: ticket.color_estado }}>
                          {ticket.estado}
                        </span>
                      </div>
                      <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 leading-snug truncate">
                        {ticket.titulo}
                      </h2>
                    </div>

                    {/* Botón cerrar — visible, con contraste explícito */}
                    <button
                      onClick={handleClose}
                      aria-label="Cerrar"
                      className="flex-shrink-0 flex items-center justify-center w-9 h-9 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 hover:border-red-200 dark:hover:border-red-800 transition-all duration-150 shadow-sm"
                    >
                      <XMarkIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* ── Cuerpo: dos columnas con scroll independiente ─────────── */}
                {/*
                  FIX: min-h-0 es crítico para que flex-1 respete el max-height
                  del contenedor padre y active el overflow-y-auto de cada columna.
                */}
                <div className="flex flex-1 min-h-0 overflow-hidden">

                  {/* ── Columna izquierda: info del ticket ─────────────────── */}
                  <div className="w-72 flex-shrink-0 border-r border-gray-100 dark:border-gray-800 overflow-y-auto bg-gray-50/60 dark:bg-gray-800/30">
                    <div className="px-5 py-5 space-y-6">

                      <InfoSection title="Descripción">
                        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">
                          {ticket.descripcion}
                        </p>
                      </InfoSection>

                      <InfoSection title="Información del caso">
                        <div className="space-y-2.5">
                          <MetaRow icon={<TagIcon className="w-3.5 h-3.5" />} label="Origen" value={ticket.origen} />
                          <MetaRow icon={<CalendarIcon className="w-3.5 h-3.5" />} label="Entrega" value={formatDate(ticket.fecha_entrega)} />
                          <MetaRow icon={<CalendarIcon className="w-3.5 h-3.5" />} label="Creado" value={formatDate(ticket.created_at)} />
                          {ticket.id_tenant && (
                            <MetaRow icon={<GlobeAltIcon className="w-3.5 h-3.5" />} label="Tenant" value={`ID ${ticket.id_tenant}`} />
                          )}
                        </div>
                      </InfoSection>

                      <InfoSection title="Contacto">
                        <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-3.5 space-y-2.5 bg-white dark:bg-gray-800/60">
                          <MetaRow icon={<UserIcon className="w-3.5 h-3.5" />} label="Nombre" value={ticket.contacto_nombre || '—'} />
                          {ticket.contacto_email && (
                            <MetaRow icon={<EnvelopeIcon className="w-3.5 h-3.5" />} label="Email" value={ticket.contacto_email} />
                          )}
                          {ticket.contacto_telefono && (
                            <MetaRow icon={<PhoneIcon className="w-3.5 h-3.5" />} label="Teléfono" value={ticket.contacto_telefono} />
                          )}
                        </div>
                      </InfoSection>
                    </div>
                  </div>

                  {/* ── Columna derecha: gestiones + nueva gestión ─────────── */}
                  <div className="flex flex-col flex-1 min-w-0 min-h-0">

                    {/* Timeline con scroll interno independiente */}
                    {/* FIX: flex-1 + overflow-y-auto dentro de un contenedor con min-h-0 */}
                    <div className="flex-1 overflow-y-auto px-6 py-5">
                      {gestiones.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full min-h-[120px] text-center">
                          <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-3">
                            <ChatBubbleLeftEllipsisIcon className="w-6 h-6 text-gray-400 dark:text-gray-500" />
                          </div>
                          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Sin gestiones registradas</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Agrega la primera gestión abajo</p>
                        </div>
                      ) : (
                        <div className="space-y-0">
                          <p className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-4">
                            Historial de gestiones
                          </p>
                          {gestiones.map((g, idx) => (
                            <GestionTimelineItem key={g.id} gestion={g} isLast={idx === gestiones.length - 1} />
                          ))}
                          <div ref={timelineEndRef} />
                        </div>
                      )}
                    </div>

                    {/* Panel nueva gestión — fijo al fondo de la columna */}
                    <div className="flex-shrink-0 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 px-6 py-4 space-y-3">

                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-md bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                          <PaperAirplaneIcon className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        </div>
                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Registrar gestión</p>
                      </div>

                      {/* Selector de estado */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1">
                          <InformationCircleIcon className="w-3 h-3" />
                          Estado del ticket <span className="text-red-400">*</span>
                        </label>
                        <div className="flex items-center gap-3">
                          <div className="relative w-56">
                            {estadoActual && (
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full pointer-events-none z-10"
                                style={{ backgroundColor: estadoActual.color_hex }} />
                            )}
                            <select
                              value={idEstado}
                              onChange={e => { setIdEstado(Number(e.target.value)); setError(''); }}
                              className={[
                                'w-full h-8 text-xs rounded-lg border transition-colors appearance-none',
                                'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200',
                                'focus:outline-none focus:ring-2',
                                estadoActual ? 'pl-6 pr-7' : 'pl-2.5 pr-7',
                                !idEstado
                                  ? 'border-gray-200 dark:border-gray-700 focus:ring-blue-500/20 focus:border-blue-400'
                                  : 'focus:ring-blue-500/20 focus:border-blue-400',
                              ].join(' ')}
                              style={idEstado && estadoActual
                                ? { borderColor: estadoActual.color_hex + '80' }
                                : { borderColor: '#e5e7eb' }}
                            >
                              <option value={0}>Seleccionar estado...</option>
                              {estados.map(e => (
                                <option key={e.id} value={e.id}>{e.nombre}</option>
                              ))}
                            </select>
                            <svg className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none"
                              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                          <AnimatePresence>
                            {estadoActual && idEstado !== ticket.id_estado && (
                              <motion.span
                                initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                                className="text-[10px] text-amber-500 dark:text-amber-400 flex items-center gap-1">
                                <ExclamationCircleIcon className="w-3 h-3 flex-shrink-0" />
                                {ticket.estado} → <strong style={{ color: estadoActual.color_hex }}>{estadoActual.nombre}</strong>
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      {/* Comentario con auto-resize + contador de caracteres */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                          Comentario <span className="text-red-400">*</span>
                        </label>
                        <div className="flex gap-2 items-start">
                          <div className="flex-1 space-y-1">
                            {/*
                              FIX: resize-y permite redimensionar manualmente.
                              El hook useAutoResize crece el campo automáticamente
                              hasta maxHeight=200px, luego activa scroll interno.
                            */}
                            <textarea
                              ref={textareaRef}
                              value={comentario}
                              onChange={e => handleComentarioChange(e.target.value)}
                              placeholder="Describe la acción realizada, el hallazgo o el seguimiento..."
                              className={[
                                'w-full px-3 py-2 text-xs rounded-lg border transition-colors resize-y',
                                'bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200',
                                'focus:outline-none focus:ring-2',
                                error
                                  ? 'border-red-400 focus:ring-red-400/20'
                                  : 'border-gray-200 dark:border-gray-700 focus:ring-blue-500/20 focus:border-blue-400',
                              ].join(' ')}
                              style={{ minHeight: '60px', maxHeight: '200px' }}
                            />
                            {/* Contador de caracteres */}
                            <div className="flex items-center justify-between">
                              <AnimatePresence>
                                {error && (
                                  <motion.p
                                    initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                    className="text-[11px] text-red-500 flex items-center gap-1">
                                    <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
                                    {error}
                                  </motion.p>
                                )}
                                {!error && <span />}
                              </AnimatePresence>
                              <span className={`text-[10px] tabular-nums ${charsWarning ? 'text-amber-500' : 'text-gray-400 dark:text-gray-600'}`}>
                                {comentario.length}/{MAX_CHARS}
                              </span>
                            </div>
                          </div>
                          <motion.button
                            whileTap={{ scale: 0.97 }}
                            onClick={handleGuardar}
                            disabled={guardando}
                            className="flex-shrink-0 self-start h-8 px-4 flex items-center gap-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-150 shadow-sm whitespace-nowrap"
                          >
                            {guardando
                              ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              : <CheckCircleIcon className="w-3.5 h-3.5" />
                            }
                            {guardando ? 'Guardando...' : 'Guardar'}
                          </motion.button>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

// ─── Timeline item ────────────────────────────────────────────────────────────

const GestionTimelineItem: React.FC<{ gestion: GestionResponse; isLast: boolean }> = ({ gestion, isLast }) => {
  const cambioEstado = gestion.id_estado_anterior !== gestion.id_estado_nuevo;

  return (
    <div className="relative flex gap-3 pb-5">
      {!isLast && (
        <div className="absolute left-[13px] top-7 bottom-0 w-px bg-gray-100 dark:bg-gray-800" />
      )}
      <div className="relative z-10 w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center mt-0.5 ring-4 ring-white dark:ring-gray-900"
        style={{ backgroundColor: gestion.color_nuevo + '20' }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: gestion.color_nuevo }} />
      </div>
      <div className="flex-1 min-w-0 bg-white dark:bg-gray-800/60 rounded-xl border border-gray-100 dark:border-gray-700/80 px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-600 dark:text-gray-300">
            <UserIcon className="w-3 h-3 text-gray-400" />
            {gestion.autor}
          </span>
          <span className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-gray-500 flex-shrink-0">
            <ClockIcon className="w-3 h-3" />
            {formatDate(gestion.created_at)}
          </span>
        </div>
        {cambioEstado && (
          <div className="flex items-center gap-1.5 mb-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
              style={{ backgroundColor: gestion.color_anterior + '18', color: gestion.color_anterior }}>
              <span className="w-1 h-1 rounded-full" style={{ backgroundColor: gestion.color_anterior }} />
              {gestion.estado_anterior}
            </span>
            <ArrowRightIcon className="w-3 h-3 text-gray-400 flex-shrink-0" />
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
              style={{ backgroundColor: gestion.color_nuevo + '18', color: gestion.color_nuevo }}>
              <span className="w-1 h-1 rounded-full" style={{ backgroundColor: gestion.color_nuevo }} />
              {gestion.estado_nuevo}
            </span>
          </div>
        )}
        {gestion.comentario && (
          <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">
            {gestion.comentario}
          </p>
        )}
      </div>
    </div>
  );
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const InfoSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div>
    <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">{title}</p>
    {children}
  </div>
);

const MetaRow: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="flex items-start gap-2.5 text-xs">
    <span className="text-gray-400 dark:text-gray-500 flex-shrink-0 mt-0.5">{icon}</span>
    <span className="text-gray-400 dark:text-gray-500 w-16 flex-shrink-0">{label}</span>
    <span className="text-gray-700 dark:text-gray-300 font-medium break-all">{value}</span>
  </div>
);

const formatDate = (raw: string) => {
  if (!raw) return '—';
  try {
    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date(raw));
  } catch { return raw; }
};

export default GestionarTicketModal;