import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { XMarkIcon, TicketIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';
import { crearTicketApi, nivelesTicketApi } from '../api';
import { TicketRequest, RefItem } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

const EMPTY: TicketRequest = {
  titulo: '',
  descripcion: '',
  id_nivel: 0,
  id_origen: 1,       // 1 = Interno por defecto
  contacto_nombre: '',
  contacto_email: '',
  contacto_telefono: '',
};

const NuevoTicketModal: React.FC<Props> = ({ isOpen, onClose, onSuccess, onError }) => {
  const [form, setForm]     = useState<TicketRequest>(EMPTY);
  const [niveles, setNiveles] = useState<RefItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors]   = useState<Partial<Record<keyof TicketRequest, string>>>({});
  // id_origen: 1=Interno, 2=Proveedor (externo)
  const esProveedor = form.id_origen === 2;

  // ─── Cargar catálogos al abrir ──────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    setForm(EMPTY);
    setErrors({});
    nivelesTicketApi()
      .then(r => setNiveles(r.data ?? []))
      .catch(() => {});
  }, [isOpen]);

  // ─── Bloquear scroll del body cuando el modal está abierto ─────────────────
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const set = (field: keyof TicketRequest, value: string | number | null) => {
    setForm(p => ({ ...p, [field]: value }));
    setErrors(p => ({ ...p, [field]: '' }));
  };

  const validate = (): boolean => {
    const e: Partial<Record<keyof TicketRequest, string>> = {};
    if (!form.titulo.trim())      e.titulo      = 'El título es obligatorio';
    if (!form.descripcion.trim()) e.descripcion = 'La descripción es obligatoria';
    if (!form.id_nivel)           e.id_nivel    = 'Selecciona el nivel de prioridad';

    // Contacto obligatorio solo si se escala al proveedor
    if (esProveedor) {
      if (!form.contacto_nombre.trim()) e.contacto_nombre = 'El nombre del contacto es obligatorio';
      if (!form.contacto_email?.trim()) e.contacto_email  = 'El email es obligatorio al escalar';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await crearTicketApi(form);
      onSuccess('Ticket registrado exitosamente');
      onClose();
    } catch (err: any) {
      onError(err?.response?.data?.error ?? 'Error al registrar el ticket');
    } finally {
      setLoading(false);
    }
  };

  const nivelActivo = niveles.find(n => n.id === form.id_nivel);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="bd"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          />

          {/* Modal centrado */}
          <div
            className="fixed inset-0 z-50 overflow-y-auto"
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
              className="relative w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
              style={{ maxHeight: 'calc(100dvh - 48px)' }}
            >
              {/* ── Header ────────────────────────────────────────────────── */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                    <TicketIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Reportar caso</h2>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Completa los datos del nuevo ticket</p>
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

              {/* ── Body ──────────────────────────────────────────────────── */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

                {/* Título */}
                <F label="Título del caso" required error={errors.titulo}>
                  <input
                    value={form.titulo}
                    onChange={e => set('titulo', e.target.value)}
                    placeholder="Resumen breve del problema o solicitud..."
                    className={inp(!!errors.titulo)}
                  />
                </F>

                {/* Descripción */}
                <F label="Descripción" required error={errors.descripcion}>
                  <textarea
                    rows={3}
                    value={form.descripcion}
                    onChange={e => set('descripcion', e.target.value)}
                    placeholder="Explica el contexto, pasos para reproducir e impacto..."
                    className={inp(!!errors.descripcion)}
                  />
                </F>

                {/* Nivel de prioridad — fila completa */}
                <F label="Nivel de prioridad" required error={errors.id_nivel}>
                  <select
                    value={form.id_nivel}
                    onChange={e => set('id_nivel', Number(e.target.value))}
                    className={inp(!!errors.id_nivel)}
                  >
                    <option value={0}>Seleccionar nivel...</option>
                    {niveles.map(n => (
                      <option key={n.id} value={n.id}>{n.nombre}</option>
                    ))}
                  </select>
                </F>

                {/* Toggle proveedor */}
                <div>
                  <button
                    type="button"
                    onClick={() => set('id_origen', esProveedor ? 1 : 2)}
                    className={`h-9 px-4 inline-flex items-center gap-2.5 rounded-lg border text-xs font-medium transition-all duration-200 ${
                      esProveedor
                        ? 'bg-amber-500 border-amber-500 text-white shadow-sm shadow-amber-200 dark:shadow-amber-900/30'
                        : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-amber-400 hover:text-amber-600 dark:hover:text-amber-400'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-sm border-[1.5px] inline-flex items-center justify-center flex-shrink-0 transition-colors ${
                      esProveedor ? 'border-white bg-transparent' : 'border-current'
                    }`}>
                      <AnimatePresence>
                        {esProveedor && (
                          <motion.svg key="p" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                            transition={{ duration: 0.1 }} viewBox="0 0 10 10" className="w-2.5 h-2.5" fill="none">
                            <polyline points="1.5,5 4,7.5 8.5,2.5" stroke="white"
                              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                          </motion.svg>
                        )}
                      </AnimatePresence>
                    </span>
                    Escalar a proveedor
                  </button>
                  {esProveedor && (
                    <p className="text-xs text-amber-500 mt-1">Este caso se enviará al proveedor</p>
                  )}
                </div>

                {/* Separador + sección contacto — solo visible si esProveedor */}
                <AnimatePresence>
                  {esProveedor && (
                    <motion.div
                      key="contacto"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden space-y-5"
                    >
                      <div className="border-t border-dashed border-amber-200 dark:border-amber-800/40 pt-1">
                        <p className="text-xs font-semibold text-amber-400 dark:text-amber-500 uppercase tracking-widest">
                          Datos del contacto en el proveedor
                        </p>
                      </div>

                      {/* Nombre */}
                      <F label="Nombre del contacto" required error={errors.contacto_nombre}>
                        <input
                          value={form.contacto_nombre}
                          onChange={e => set('contacto_nombre', e.target.value)}
                          placeholder="Nombre completo..."
                          className={inp(!!errors.contacto_nombre)}
                        />
                      </F>

                      {/* Email + Teléfono */}
                      <div className="grid grid-cols-2 gap-4">
                        <F label="Correo electrónico" required error={errors.contacto_email}>
                          <input
                            type="email"
                            value={form.contacto_email ?? ''}
                            onChange={e => set('contacto_email', e.target.value)}
                            placeholder="correo@ejemplo.com"
                            className={inp(!!errors.contacto_email)}
                          />
                        </F>
                        <F label="Teléfono">
                          <input
                            value={form.contacto_telefono ?? ''}
                            onChange={e => set('contacto_telefono', e.target.value)}
                            placeholder="+57 300 000 0000"
                            className={inp(false)}
                          />
                        </F>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* ── Footer ────────────────────────────────────────────────── */}
              <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 flex items-center justify-between gap-3">
                {/* resumen nivel seleccionado */}
                <div className="text-xs text-gray-400 dark:text-gray-500">
                  {nivelActivo ? (
                    <span className="inline-flex items-center gap-1.5">
                      Prioridad:&nbsp;
                      <span className="font-semibold" style={{ color: nivelActivo.color_hex }}>
                        {nivelActivo.nombre}
                      </span>
                    </span>
                  ) : 'Sin nivel seleccionado'}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={onClose}
                    className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    Cancelar
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleSubmit}
                    disabled={loading}
                    className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-2"
                  >
                    {loading && (
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    )}
                    {loading ? 'Registrando...' : 'Registrar ticket'}
                  </motion.button>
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

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inp = (err: boolean) => [
  'w-full px-3 py-2 text-sm rounded-lg border transition-colors',
  'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100',
  'focus:outline-none focus:ring-2',
  err
    ? 'border-red-400 focus:ring-red-400/25'
    : 'border-gray-200 dark:border-gray-700 focus:ring-blue-500/25 focus:border-blue-500',
].join(' ');

const F: React.FC<{
  label: string; required?: boolean; error?: string; className?: string; children: React.ReactNode;
}> = ({ label, required, error, className = '', children }) => (
  <div className={`space-y-1.5 ${className}`}>
    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
      {label}{required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
    {children}
    {error && !error.includes('id_nivel') && (
      <p className="text-xs text-red-500 flex items-center gap-1">
        <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" /> {error}
      </p>
    )}
  </div>
);

export default NuevoTicketModal;