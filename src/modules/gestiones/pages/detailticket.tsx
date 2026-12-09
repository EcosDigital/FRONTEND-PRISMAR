import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  CalendarIcon,
  TagIcon,
  GlobeAltIcon,
} from '@heroicons/react/24/outline';
import { TicketResponse } from '../types';

interface Props {
  ticket: TicketResponse | null;
  isOpen: boolean;
  onClose: () => void;
}

const DetalleTicketDrawer: React.FC<Props> = ({ ticket, isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && ticket && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          />

          {/* Drawer */}
          <motion.div
            key="drawer"
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="fixed right-0 top-0 z-50 h-full w-full max-w-lg bg-white dark:bg-gray-900 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                      #{String(ticket.id).padStart(5, '0')}
                    </span>
                    {/* Badge nivel */}
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor: ticket.color_nivel + '22',
                        color: ticket.color_nivel,
                      }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: ticket.color_nivel }} />
                      {ticket.nivel}
                    </span>
                    {/* Badge estado */}
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold"
                      style={{
                        backgroundColor: ticket.color_estado + '22',
                        color: ticket.color_estado,
                      }}
                    >
                      {ticket.estado}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {ticket.titulo}
                  </h2>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition-colors flex-shrink-0"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

              {/* Descripción */}
              <Section title="Descripción">
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {ticket.descripcion}
                </p>
              </Section>

              {/* Metadatos */}
              <Section title="Información del caso">
                <div className="space-y-3">
                  <MetaRow icon={<TagIcon className="w-4 h-4" />} label="Origen" value={ticket.origen} />
                  <MetaRow
                    icon={<CalendarIcon className="w-4 h-4" />}
                    label="Fecha de entrega"
                    value={formatDate(ticket.fecha_entrega)}
                  />
                  <MetaRow
                    icon={<CalendarIcon className="w-4 h-4" />}
                    label="Creado"
                    value={formatDate(ticket.created_at)}
                  />
                  {ticket.id_tenant && (
                    <MetaRow
                      icon={<GlobeAltIcon className="w-4 h-4" />}
                      label="Tenant"
                      value={`ID ${ticket.id_tenant}`}
                    />
                  )}
                </div>
              </Section>

              {/* Contacto */}
              <Section title="Datos de contacto">
                <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-3 bg-gray-50 dark:bg-gray-800/50">
                  <MetaRow icon={<UserIcon className="w-4 h-4" />} label="Nombre" value={ticket.contacto_nombre} />
                  {ticket.contacto_email && (
                    <MetaRow icon={<EnvelopeIcon className="w-4 h-4" />} label="Email" value={ticket.contacto_email} />
                  )}
                  {ticket.contacto_telefono && (
                    <MetaRow icon={<PhoneIcon className="w-4 h-4" />} label="Teléfono" value={ticket.contacto_telefono} />
                  )}
                </div>
              </Section>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cerrar
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// ─── Helpers de UI ────────────────────────────────────────────────────────────

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div>
    <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">{title}</p>
    {children}
  </div>
);

const MetaRow: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="flex items-center gap-3 text-sm">
    <span className="text-gray-400 dark:text-gray-500 flex-shrink-0">{icon}</span>
    <span className="text-gray-500 dark:text-gray-400 w-28 flex-shrink-0">{label}</span>
    <span className="text-gray-800 dark:text-gray-200 font-medium truncate">{value}</span>
  </div>
);

const formatDate = (raw: string) => {
  if (!raw) return '—';
  try {
    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).format(new Date(raw));
  } catch {
    return raw;
  }
};

export default DetalleTicketDrawer;