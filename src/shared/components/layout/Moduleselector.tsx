import React, { Fragment, useEffect, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  CheckCircleIcon,
  Squares2X2Icon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import {
  LayoutGrid, Building2, FileText, Workflow, Calendar, Receipt,
  Calculator, Building, Wallet, PiggyBank, Users, Target,
  FileBarChart, Mail, Headphones, FolderKanban, Clock, Package,
  ShoppingCart, UserCircle, DollarSign, Fingerprint, Palmtree,
  Award, UserPlus, BarChart3, FileSearch, Brain, Bell, Settings,
  Home, LucideIcon,
} from 'lucide-react';
import { useModule } from '../../context/ModuleContext';

const iconMap: Record<string, LucideIcon> = {
  Building2, FileText, Workflow, Calendar, Receipt, Calculator,
  Building, Wallet, PiggyBank, Users, Target, FileBarChart, Mail,
  Headphones, FolderKanban, LayoutGrid, Clock, Package, ShoppingCart,
  UserCircle, DollarSign, Fingerprint, Palmtree, Award, UserPlus,
  BarChart3, FileSearch, Brain, Bell, Settings, Home,
};

const colorHexMap: Record<string, { primary: string; light: string }> = {
  slate:   { primary: '#64748b', light: '#94a3b8' },
  gray:    { primary: '#6b7280', light: '#9ca3af' },
  zinc:    { primary: '#71717a', light: '#a1a1aa' },
  red:     { primary: '#ef4444', light: '#f87171' },
  orange:  { primary: '#f97316', light: '#fb923c' },
  amber:   { primary: '#f59e0b', light: '#fbbf24' },
  yellow:  { primary: '#eab308', light: '#facc15' },
  lime:    { primary: '#84cc16', light: '#a3e635' },
  green:   { primary: '#22c55e', light: '#4ade80' },
  emerald: { primary: '#10b981', light: '#34d399' },
  teal:    { primary: '#14b8a6', light: '#2dd4bf' },
  cyan:    { primary: '#06b6d4', light: '#22d3ee' },
  sky:     { primary: '#0ea5e9', light: '#38bdf8' },
  blue:    { primary: '#3b82f6', light: '#60a5fa' },
  indigo:  { primary: '#6366f1', light: '#818cf8' },
  violet:  { primary: '#8b5cf6', light: '#a78bfa' },
  purple:  { primary: '#a855f7', light: '#c084fc' },
  fuchsia: { primary: '#d946ef', light: '#e879f9' },
  pink:    { primary: '#ec4899', light: '#f472b6' },
  rose:    { primary: '#f43f5e', light: '#fb7185' },
};

const fallbackColors = [
  { primary: '#3b82f6', light: '#60a5fa' },
  { primary: '#10b981', light: '#34d399' },
  { primary: '#8b5cf6', light: '#a78bfa' },
  { primary: '#f97316', light: '#fb923c' },
  { primary: '#f43f5e', light: '#fb7185' },
  { primary: '#6366f1', light: '#818cf8' },
  { primary: '#06b6d4', light: '#22d3ee' },
  { primary: '#eab308', light: '#facc15' },
  { primary: '#ef4444', light: '#f87171' },
  { primary: '#14b8a6', light: '#2dd4bf' },
];

const getModuleColorTokens = (modulo: any, index: number): { primary: string; light: string } => {
  if (modulo.bg_color) {
    const match = modulo.bg_color.match(/bg-([a-zA-Z]+)-(\d+)/);
    if (match && colorHexMap[match[1].toLowerCase()]) {
      return colorHexMap[match[1].toLowerCase()];
    }
  }
  return fallbackColors[index % fallbackColors.length];
};

interface ModuleSelectorProps {
  isOpen: boolean;
  onClose: () => void;
}

const ModuleSelector: React.FC<ModuleSelectorProps> = ({ isOpen, onClose }) => {
  const { modulos, moduloActivo, loading, error, modulosCargados, setModuloActivo, cargarModulos } = useModule();
  const [search, setSearch] = useState('');
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  // Observar cambios en la clase 'dark' del <html> para adaptar inline styles
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isOpen && !modulosCargados && !loading) cargarModulos();
    if (!isOpen) setSearch('');
  }, [isOpen, modulosCargados, loading, cargarModulos]);

  const getIconComponent = (iconName?: string): React.ReactNode => {
    const IconComponent = iconName ? iconMap[iconName] : null;
    const Icon = IconComponent || LayoutGrid;
    return <Icon className="w-6 h-6" />;
  };

  const filteredModulos = modulos.filter(m =>
    m.title?.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelectModule = (modulo: any) => {
    setModuloActivo(modulo);
    onClose();
  };

  // Tokens de superficie que no pueden expresarse con dark: en inline styles
  const t = {
    cardBg:     isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
    cardBorder: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)',
    pillBg:     isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
    pillBorder: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.09)',
    pillText:   isDark ? '#64748b' : '#9ca3af',
    scrollbar:  isDark ? '#334155 transparent' : '#d1d5db transparent',
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>

        {/* Backdrop */}
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100"
          leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"
        >
          <div className="fixed inset-0 backdrop-blur-md bg-black/40 dark:bg-black/65" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300" enterFrom="opacity-0 scale-90 translate-y-8" enterTo="opacity-100 scale-100 translate-y-0"
              leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-5xl transform overflow-hidden rounded-3xl shadow-2xl transition-all
                bg-white border border-gray-200
                dark:bg-slate-900 dark:border-white/10">

                {/* ── HEADER ── */}
                <div className="relative px-8 pt-8 pb-6 overflow-hidden border-b
                  bg-gradient-to-br from-slate-50 to-white border-gray-100
                  dark:bg-gradient-to-br dark:from-slate-900 dark:to-slate-800/80 dark:border-white/8">

                  {/* Orbes decorativos */}
                  <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full blur-3xl pointer-events-none opacity-[0.07] dark:opacity-[0.18]"
                    style={{ background: 'radial-gradient(circle, #6366f1, transparent)' }} />
                  <div className="absolute -top-8 right-16 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-[0.06] dark:opacity-[0.12]"
                    style={{ background: 'radial-gradient(circle, #06b6d4, transparent)' }} />

                  <div className="relative flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-1.5 h-1.5 rounded-full animate-pulse bg-indigo-500 dark:bg-cyan-400" />
                        <span className="text-xs font-semibold tracking-widest uppercase
                          text-indigo-600 dark:text-cyan-400/80">
                          Navegación
                        </span>
                      </div>
                      <Dialog.Title className="text-3xl font-bold tracking-tight leading-none mb-2
                        text-gray-900 dark:text-white">
                        Módulos del Sistema
                      </Dialog.Title>
                      <p className="text-sm font-medium text-gray-500 dark:text-slate-400">
                        Selecciona un módulo para acceder a sus funciones
                      </p>
                    </div>

                    <button
                      onClick={onClose}
                      className="flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200
                        bg-gray-100 hover:bg-gray-200 border border-gray-200 text-gray-500 hover:text-gray-800
                        dark:bg-white/5 dark:hover:bg-white/10 dark:border-white/10 dark:text-slate-400 dark:hover:text-white"
                    >
                      <XMarkIcon className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Módulo activo */}
                  <AnimatePresence>
                    {moduloActivo && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        className="relative mt-5 flex items-center gap-3 px-4 py-3 rounded-2xl
                          bg-gray-100 border border-gray-200
                          dark:bg-white/5 dark:border-white/10"
                      >
                        {(() => {
                          const idx = modulos.findIndex(m => m.id === moduloActivo.id);
                          const colors = getModuleColorTokens(moduloActivo, idx >= 0 ? idx : 0);
                          return (
                            <>
                              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                                style={{
                                  background: `linear-gradient(135deg, ${colors.primary}, ${colors.light})`,
                                  boxShadow: `0 4px 14px ${colors.primary}50`,
                                }}>
                                <span className="text-white">{getIconComponent(moduloActivo.icon)}</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-[10px] font-semibold tracking-widest uppercase
                                  text-gray-400 dark:text-slate-500">Módulo activo</p>
                                <p className="text-sm font-bold truncate text-gray-900 dark:text-white">
                                  {moduloActivo.title}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full
                                bg-emerald-50 border border-emerald-200
                                dark:bg-emerald-500/10 dark:border-emerald-500/20">
                                <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                                  Activo
                                </span>
                              </div>
                            </>
                          );
                        })()}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Buscador */}
                  {!loading && !error && modulos.length > 0 && (
                    <div className="relative mt-4">
                      <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none
                        text-gray-400 dark:text-slate-500" />
                      <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Buscar módulo..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200
                          bg-white border border-gray-200 text-gray-900 placeholder:text-gray-400
                          focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100
                          dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder:text-slate-600
                          dark:focus:border-cyan-500/50 dark:focus:ring-0"
                      />
                    </div>
                  )}
                </div>

                {/* ── CONTENT ── */}
                <div className="max-h-[55vh] overflow-y-auto px-8 py-6 bg-gray-50/60 dark:bg-transparent"
                  style={{ scrollbarWidth: 'thin', scrollbarColor: t.scrollbar }}>

                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-4">
                      <div className="relative w-14 h-14">
                        <div className="absolute inset-0 rounded-full border-2 border-indigo-100 dark:border-cyan-500/20" />
                        <div className="absolute inset-0 rounded-full border-2 border-t-indigo-500 dark:border-t-cyan-400 animate-spin" />
                        <div className="absolute inset-2 rounded-full border-2 border-t-violet-400 animate-spin"
                          style={{ animationDirection: 'reverse', animationDuration: '0.8s' }} />
                      </div>
                      <p className="text-sm font-medium tracking-wide text-gray-500 dark:text-slate-400">
                        Cargando módulos...
                      </p>
                    </div>

                  ) : error ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-4">
                      <div className="w-16 h-16 rounded-2xl flex items-center justify-center
                        bg-red-50 border border-red-200 dark:bg-red-500/10 dark:border-red-500/20">
                        <XMarkIcon className="w-8 h-8 text-red-500 dark:text-red-400" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-semibold mb-1 text-gray-900 dark:text-white">
                          Error al cargar módulos
                        </p>
                        <p className="text-xs mb-4 max-w-xs text-gray-500 dark:text-slate-500">{error}</p>
                        <button
                          onClick={() => cargarModulos()}
                          className="px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-200
                            bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-600
                            dark:bg-cyan-500/10 dark:hover:bg-cyan-500/20 dark:border-cyan-500/20 dark:text-cyan-400"
                        >
                          Reintentar
                        </button>
                      </div>
                    </div>

                  ) : filteredModulos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-3">
                      <div className="w-16 h-16 rounded-2xl flex items-center justify-center
                        bg-gray-100 border border-gray-200 dark:bg-white/5 dark:border-white/10">
                        <Squares2X2Icon className="w-7 h-7 text-gray-400 dark:text-slate-600" />
                      </div>
                      <p className="text-sm text-gray-400 dark:text-slate-500">
                        {search ? `Sin resultados para "${search}"` : 'No hay módulos disponibles'}
                      </p>
                    </div>

                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                      {filteredModulos.map((modulo, index) => {
                        const isActive = moduloActivo?.id === modulo.id;
                        const isHovered = hoveredId === modulo.id;
                        const colors = getModuleColorTokens(modulo, index);
                        const highlighted = isActive || isHovered;

                        return (
                          <motion.button
                            key={modulo.id}
                            onClick={() => handleSelectModule(modulo)}
                            onHoverStart={() => setHoveredId(modulo.id)}
                            onHoverEnd={() => setHoveredId(null)}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.04, duration: 0.3, ease: 'easeOut' }}
                            whileHover={{ y: -4, scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            className="relative group flex flex-col items-center text-center p-4 rounded-2xl border transition-colors duration-300 overflow-hidden"
                            style={{
                              background: isActive
                                ? `linear-gradient(160deg, ${colors.primary}${isDark ? '18' : '0d'}, ${colors.primary}${isDark ? '08' : '05'})`
                                : t.cardBg,
                              borderColor: isActive ? `${colors.primary}50` : t.cardBorder,
                              boxShadow: isActive
                                ? `0 0 0 1px ${colors.primary}25, 0 4px 20px ${colors.primary}15`
                                : 'none',
                            }}
                          >
                            {/* Glow radial al hover */}
                            <div
                              className="absolute inset-0 rounded-2xl transition-opacity duration-300 pointer-events-none"
                              style={{
                                background: `radial-gradient(ellipse at 50% 0%, ${colors.primary}${isDark ? '14' : '0b'}, transparent 70%)`,
                                opacity: highlighted ? 1 : 0,
                              }}
                            />

                            {/* Badge activo */}
                            <AnimatePresence>
                              {isActive && (
                                <motion.div
                                  initial={{ scale: 0, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0, opacity: 0 }}
                                  className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center"
                                  style={{ background: '#10b981', boxShadow: '0 2px 8px rgba(16,185,129,0.5)' }}
                                >
                                  <CheckCircleIcon className="w-3.5 h-3.5 text-white" />
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {/* Icono con gradiente del módulo */}
                            <div className="relative mb-3 z-10">
                              <div
                                className="w-12 h-12 rounded-2xl flex items-center justify-center transition-shadow duration-300"
                                style={{
                                  background: `linear-gradient(135deg, ${colors.primary}, ${colors.light})`,
                                  boxShadow: highlighted
                                    ? `0 8px 24px ${colors.primary}50`
                                    : `0 4px 12px ${colors.primary}30`,
                                }}
                              >
                                <span className="text-white drop-shadow-sm">
                                  {getIconComponent(modulo.icon)}
                                </span>
                              </div>
                            </div>

                            {/* Título */}
                            <h3 className={`relative z-10 font-bold text-xs leading-tight mb-1.5 transition-colors duration-200 ${
                              isActive
                                ? 'text-gray-900 dark:text-white'
                                : 'text-gray-600 dark:text-slate-300 group-hover:text-gray-900 dark:group-hover:text-white'
                            }`}>
                              {modulo.title}
                            </h3>

                            {/* Pill de opciones */}
                            {modulo.children && modulo.children.length > 0 && (
                              <span
                                className="relative z-10 text-[9px] font-bold px-2 py-0.5 rounded-full transition-all duration-200"
                                style={{
                                  background: isActive ? `${colors.primary}18` : t.pillBg,
                                  border: `1px solid ${isActive ? colors.primary + '35' : t.pillBorder}`,
                                  color: isActive ? colors.primary : t.pillText,
                                }}
                              >
                                {modulo.children.length} opciones
                              </span>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* ── FOOTER ── */}
                <div className="relative px-8 py-5 border-t
                  bg-gray-50 border-gray-100
                  dark:bg-transparent dark:border-white/8">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-gray-900 dark:text-white">
                        {modulos.length}
                      </span>
                      <span className="text-sm text-gray-400 dark:text-slate-500">
                        {modulos.length === 1 ? 'módulo disponible' : 'módulos disponibles'}
                        {search && filteredModulos.length !== modulos.length && (
                          <span className="ml-1 text-indigo-500 dark:text-cyan-400">
                            · {filteredModulos.length} encontrados
                          </span>
                        )}
                      </span>
                    </div>
                    <button
                      onClick={onClose}
                      className="px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-200
                        bg-gray-100 hover:bg-gray-200 border border-gray-200 text-gray-600 hover:text-gray-900
                        dark:bg-white/5 dark:hover:bg-white/10 dark:border-white/10 dark:text-slate-300 dark:hover:text-white"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>

              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default ModuleSelector;