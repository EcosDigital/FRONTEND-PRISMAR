import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeftIcon,
  ArchiveBoxIcon,
  PlusCircleIcon,
  ArrowDownCircleIcon,
  ClockIcon,
  ArrowRightIcon,
  BuildingStorefrontIcon,
  TableCellsIcon,
  ExclamationTriangleIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';

/* ─────────────────────────────────────────────
   TIPOS
───────────────────────────────────────────── */
interface PrimaryAction {
  id: string;
  title: string;
  microcopy: string;
  icon: React.ElementType;
  path: string;
  cardBg: string;
  cardBorder: string;
  iconBg: string;
  iconColor: string;
  accentBar: string;
  badge?: string;
  badgeStyle?: string;
  /** bandera visual de alerta */
  alert?: boolean;
}

interface SecondaryAction {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  path: string;
  iconBg: string;
  iconColor: string;
}

/* ─────────────────────────────────────────────
   SKELETON mini
───────────────────────────────────────────── */
const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`animate-pulse rounded-2xl bg-slate-200 dark:bg-gray-700/60 ${className}`} />
);

/* ─────────────────────────────────────────────
   INVENTARIO PAGE
───────────────────────────────────────────── */
const InventarioPage: React.FC = () => {
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState(false);
  const [tapped, setTapped] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 650);
    return () => clearTimeout(t);
  }, []);

  /* ── Acciones principales ── */
  const primaryActions: PrimaryAction[] = [
    {
      id: 'articulos',
      title: 'Artículos',
      microcopy: 'Ver y editar productos',
      icon: ArchiveBoxIcon,
      path: '/inventario/search-articulos',
      cardBg: 'bg-blue-100 dark:bg-blue-950/50',
      cardBorder: 'border-blue-300 dark:border-blue-800/40',
      iconBg: 'bg-blue-200 dark:bg-blue-900/70',
      iconColor: 'text-blue-700 dark:text-blue-400',
      accentBar: 'bg-blue-500',
      badge: '84 items',
      badgeStyle: 'bg-blue-200 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300',
    },
    {
      id: 'entradas',
      title: 'Entradas',
      microcopy: 'Agrega productos',
      icon: PlusCircleIcon,
      path: '/inventario/search-entradas',
      cardBg: 'bg-emerald-100 dark:bg-emerald-950/50',
      cardBorder: 'border-emerald-300 dark:border-emerald-800/40',
      iconBg: 'bg-emerald-200 dark:bg-emerald-900/70',
      iconColor: 'text-emerald-700 dark:text-emerald-400',
      accentBar: 'bg-emerald-500',
      badge: '+3 hoy',
      badgeStyle: 'bg-emerald-200 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
    },
    {
      id: 'bajas',
      title: 'Bajas',
      microcopy: 'Registra pérdidas',
      icon: ArrowDownCircleIcon,
      path: '/inventario/search-bajas',
      cardBg: 'bg-red-100 dark:bg-red-950/50',
      cardBorder: 'border-red-300 dark:border-red-800/40',
      iconBg: 'bg-red-200 dark:bg-red-900/70',
      iconColor: 'text-red-700 dark:text-red-400',
      accentBar: 'bg-red-500',
      badge: '3 bajos',
      badgeStyle: 'bg-red-200 text-red-800 dark:bg-red-900/60 dark:text-red-300',
      alert: true,
    },
    {
      id: 'movimientos',
      title: 'Traslados',
      microcopy: 'Prestamos realizados',
      icon: ClockIcon,
      path: '/inventario/search-traslados',
      cardBg: 'bg-yellow-100 dark:bg-yellow-950/50',
      cardBorder: 'border-yellow-300 dark:border-yellow-800/40',
      iconBg: 'bg-yellow-200 dark:bg-yellow-900/70',
      iconColor: 'text-yellow-700 dark:text-yellow-400',
      accentBar: 'bg-yellow-500',
      badge: '12 hoy',
      badgeStyle: 'bg-yellow-200 text-yellow-800 dark:bg-yellow-900/60 dark:text-yellow-300',
    },
  ];

  /* ── Acciones secundarias ── */
  const secondaryActions: SecondaryAction[] = [
    {
      id: 'kardex',
      title: 'Kardex',
      description: 'Control detallado por producto',
      icon: TableCellsIcon,
      path: '/inventario/kardex',
      iconBg: 'bg-slate-100 dark:bg-gray-700/60',
      iconColor: 'text-slate-600 dark:text-gray-400',
    },
    {
      id: 'bodegas',
      title: 'Bodegas',
      description: 'Gestiona tus almacenes',
      icon: BuildingStorefrontIcon,
      path: '/inventario/search-bodegas',
      iconBg: 'bg-slate-100 dark:bg-gray-700/60',
      iconColor: 'text-slate-600 dark:text-gray-400',
    },
  ];

  /* ── Variants animación ── */
  const pageVariants = {
    initial: { opacity: 0, x: 40 },
    animate: { opacity: 1, x: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 30 } },
    exit: { opacity: 0, x: -40, transition: { duration: 0.18 } },
  };

  const containerVariants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.07 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring' as const, stiffness: 280, damping: 24 },
    },
  };

  const handleTap = (id: string, path: string) => {
    setTapped(id);
    setTimeout(() => {
      setTapped(null);
      navigate(path);
    }, 160);
  };

  /* ── Alerta de stock bajo ── */
  const hasAlert = primaryActions.some((a) => a.alert);

  /* ────────────────────────── */
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen bg-slate-100 dark:bg-gray-950 pb-10 select-none"
    >

      {/* ══ HEADER ══ */}
      <div className="sticky top-0 z-20
                      bg-slate-100/95 dark:bg-gray-950/95 backdrop-blur-md
                      px-4 sm:px-6 lg:px-8 pt-4 pb-3
                      border-b border-slate-300 dark:border-gray-800/70">
        <div className="max-w-5xl mx-auto flex items-center gap-3">

          {/* Botón volver */}
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-9 h-9 rounded-xl
                       bg-white dark:bg-gray-800
                       border border-slate-200 dark:border-gray-700
                       shadow-sm active:shadow-none transition-all flex-shrink-0
                       focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label="Volver"
          >
            <ArrowLeftIcon className="w-4 h-4 text-slate-700 dark:text-gray-300" strokeWidth={2.2} />
          </motion.button>

          {/* Título */}
          <div className="flex-1 min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
              Inventario
            </h1>
            <p className="text-xs text-slate-500 dark:text-gray-500 leading-tight">
              Controla tu stock fácilmente
            </p>
          </div>

          {/* Alerta stock bajo — solo si hay items con alert */}
          {hasAlert && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl
                         bg-red-100 dark:bg-red-950/60
                         border border-red-300 dark:border-red-800/50 flex-shrink-0"
            >
              <ExclamationTriangleIcon className="w-3.5 h-3.5 text-red-600 dark:text-red-400" strokeWidth={2} />
              <span className="text-[11px] font-semibold text-red-700 dark:text-red-400">Stock bajo</span>
            </motion.div>
          )}
        </div>
      </div>

      {/* ══ CONTENIDO ══ */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7">
        <div className="lg:grid lg:grid-cols-[1fr_300px] lg:gap-8">

          {/* ── COLUMNA PRINCIPAL ── */}
          <div className="space-y-6">

            {/* LABEL */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: loaded ? 1 : 0 }}
              transition={{ delay: 0.2 }}
              className="text-[11px] font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-widest"
            >
              ¿Qué quieres hacer?
            </motion.p>

            {/* ACCIONES PRINCIPALES */}
            <AnimatePresence mode="wait">
              {!loaded ? (
                <div key="sk" className="grid grid-cols-2 gap-3 sm:gap-4">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-[148px] sm:h-[164px]" />
                  ))}
                </div>
              ) : (
                <motion.div
                  key="cards"
                  className="grid grid-cols-2 gap-3 sm:gap-4"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                >
                  {primaryActions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <motion.button
                        key={action.id}
                        variants={itemVariants}
                        onClick={() => handleTap(action.id, action.path)}
                        whileTap={{ scale: 0.95 }}
                        animate={tapped === action.id ? { scale: 0.95 } : { scale: 1 }}
                        className={`
                          relative overflow-hidden text-left
                          rounded-2xl p-4 sm:p-5
                          ${action.cardBg} border ${action.cardBorder}
                          shadow-sm hover:shadow-md active:shadow-none
                          transition-all duration-150
                          focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                          cursor-pointer
                        `}
                      >
                        {/* Barra acento */}
                        <div className={`absolute top-0 left-0 right-0 h-[3.5px] rounded-t-2xl ${action.accentBar}`} />

                        {/* Alerta pulsante */}
                        {action.alert && (
                          <span className="absolute top-3 right-3 flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-60" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                          </span>
                        )}

                        {/* Icono */}
                        <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center mb-3 ${action.iconBg}`}>
                          <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${action.iconColor}`} strokeWidth={1.8} />
                        </div>

                        {/* Texto */}
                        <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
                          {action.title}
                        </p>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-400 mt-0.5 leading-tight">
                          {action.microcopy}
                        </p>

                        {/* Badge */}
                        {action.badge && (
                          <span className={`mt-3 inline-block text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full ${action.badgeStyle}`}>
                            {action.badge}
                          </span>
                        )}

                        {/* Flecha */}
                        <ArrowRightIcon className={`absolute bottom-3.5 right-3.5 w-3.5 h-3.5 ${action.iconColor} opacity-60`} />
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            {/* ACCIONES SECUNDARIAS (móvil / tablet) */}
            <AnimatePresence>
              {loaded && (
                <motion.div
                  className="lg:hidden space-y-3"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5, type: 'spring' as const, stiffness: 220, damping: 26 }}
                >
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-widest">
                    Más opciones
                  </p>
                  <SecondaryList actions={secondaryActions} onTap={(path) => navigate(path)} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── ASIDE desktop ── */}
          <AnimatePresence>
            {loaded && (
              <motion.aside
                className="hidden lg:flex flex-col gap-5 pt-[28px]"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3, type: 'spring' as const, stiffness: 200, damping: 26 }}
              >
                {/* Resumen rápido */}
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-widest mb-3">
                    Resumen
                  </p>
                  <div className="space-y-2">
                    {[
                      { label: 'Total productos', value: '84', icon: ArchiveBoxIcon, color: 'text-blue-600 dark:text-blue-400' },
                      { label: 'Entradas hoy', value: '3', icon: PlusCircleIcon, color: 'text-emerald-600 dark:text-emerald-400' },
                      { label: 'Stock bajo', value: '3 items', icon: ExclamationTriangleIcon, color: 'text-red-600 dark:text-red-400' },
                    ].map((s) => {
                      const SIcon = s.icon;
                      return (
                        <div key={s.label}
                          className="flex items-center gap-3 bg-white dark:bg-gray-800/80
                                     rounded-2xl px-4 py-3
                                     border border-slate-200 dark:border-gray-700/60 shadow-sm">
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0
                                          bg-slate-100 dark:bg-gray-700/60">
                            <SIcon className={`w-4 h-4 ${s.color}`} strokeWidth={2} />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs text-slate-500 dark:text-gray-500">{s.label}</p>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{s.value}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Secundarias en aside */}
                <div>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-gray-500 uppercase tracking-widest mb-3">
                    Más opciones
                  </p>
                  <SecondaryList actions={secondaryActions} onTap={(path) => navigate(path)} />
                </div>

                {/* Tip contextual */}
                <div className="bg-gradient-to-br from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-900
                                rounded-2xl p-4 shadow-lg shadow-blue-300/30 dark:shadow-blue-900/40">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
                      <CheckBadgeIcon className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-blue-200 mb-0.5 uppercase tracking-widest">
                        Tip de inventario
                      </p>
                      <p className="text-sm font-medium text-white leading-snug">
                        Registra las entradas al recibir mercancía para mantener tu stock al día. 📦
                      </p>
                    </div>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};

/* ─────────────────────────────────────────────
   SecondaryList — acciones secundarias como lista
───────────────────────────────────────────── */
const SecondaryList: React.FC<{
  actions: SecondaryAction[];
  onTap: (path: string) => void;
}> = ({ actions, onTap }) => (
  <div className="bg-white dark:bg-gray-800/80 rounded-2xl
                  border border-slate-200 dark:border-gray-700/60 shadow-sm
                  divide-y divide-slate-100 dark:divide-gray-700/50 overflow-hidden">
    {actions.map((action, i) => {
      const Icon = action.icon;
      return (
        <motion.button
          key={action.id}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.52 + i * 0.08 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onTap(action.path)}
          className="w-full flex items-center gap-3 px-4 py-3.5
                     hover:bg-slate-50 dark:hover:bg-gray-700/40
                     active:bg-slate-100 dark:active:bg-gray-700/60
                     transition-colors cursor-pointer text-left
                     focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${action.iconBg}`}>
            <Icon className={`w-4 h-4 ${action.iconColor}`} strokeWidth={2} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{action.title}</p>
            <p className="text-xs text-slate-500 dark:text-gray-500">{action.description}</p>
          </div>
          <ArrowRightIcon className="w-4 h-4 text-slate-400 dark:text-gray-500 flex-shrink-0" />
        </motion.button>
      );
    })}
  </div>
);

export default InventarioPage;