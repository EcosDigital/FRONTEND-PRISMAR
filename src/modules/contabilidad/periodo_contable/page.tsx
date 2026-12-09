import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDaysIcon,
  LockClosedIcon,
  LockOpenIcon,
  WrenchScrewdriverIcon,
  NoSymbolIcon,
  ChevronDownIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
  SparklesIcon,
  Cog6ToothIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";

import Toast, { useToast }   from "@/shared/components/common/toast";
import PageHeader             from "@/shared/components/common/pageHeader";
import Card                   from "@/shared/components/ui/Card";

import { GetAñosFiscalesApi }         from "./api";
import { AñoFiscal, ESTADO_ABIERTO }  from "./types";

import {
  GetCatalogosPeriodosApi,
  GetPeriodosPorAñoApi,
  GenerarPeriodosApi,
  UpdateEstadoPeriodoApi,
  UpdateEstadoModuloPeriodoApi,
} from "./api";
import {
  PeriodoContable,
  ControlModuloPeriodo,
  CatalogosResponse,
  ESTADO_PERIODO_ABIERTO,
  ESTADO_PERIODO_CERRADO,
  ESTADO_PERIODO_AJUSTE,
  ESTADO_PERIODO_BLOQUEADO,
  ESTADO_MODULO_ABIERTO,
  ESTADO_MODULO_CERRADO,
} from "./types";

// ─── Configuración visual de estados ─────────────────────────────────────────

interface EstadoVisual {
  label:   string;
  badge:   string;
  dot:     string;
  ring:    string;
  icon:    React.ElementType;
  bg:      string;
}

const ESTADO_PERIODO_VISUAL: Record<number, EstadoVisual> = {
  [ESTADO_PERIODO_ABIERTO]: {
    label: "Abierto",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
    dot:   "bg-emerald-500",
    ring:  "ring-emerald-400",
    icon:  LockOpenIcon,
    bg:    "bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/40",
  },
  [ESTADO_PERIODO_CERRADO]: {
    label: "Cerrado",
    badge: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
    dot:   "bg-gray-400",
    ring:  "ring-gray-300",
    icon:  LockClosedIcon,
    bg:    "bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800",
  },
  [ESTADO_PERIODO_AJUSTE]: {
    label: "Ajuste",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
    dot:   "bg-amber-500",
    ring:  "ring-amber-400",
    icon:  WrenchScrewdriverIcon,
    bg:    "bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/40",
  },
  [ESTADO_PERIODO_BLOQUEADO]: {
    label: "Bloqueado",
    badge: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
    dot:   "bg-red-500",
    ring:  "ring-red-400",
    icon:  NoSymbolIcon,
    bg:    "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800/40",
  },
};

const ESTADO_PERIODO_DEFAULT: EstadoVisual = {
  label: "—",
  badge: "bg-gray-100 text-gray-400",
  dot:   "bg-gray-300",
  ring:  "ring-gray-200",
  icon:  CalendarDaysIcon,
  bg:    "bg-gray-50 dark:bg-gray-800/40 border-gray-100 dark:border-gray-800",
};

const getEstadoPeriodoVisual = (id: number): EstadoVisual =>
  ESTADO_PERIODO_VISUAL[id] ?? ESTADO_PERIODO_DEFAULT;

const MODULO_COLOR: Record<string, string> = {
  "emerald": "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300",
  "gray":    "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400",
  "blue":    "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300",
  "amber":   "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300",
};

const getModuloBadge = (color: string) =>
  MODULO_COLOR[color] ?? MODULO_COLOR["gray"];

// ─── Mes Activo Banner ────────────────────────────────────────────────────────

const MesActivoBanner: React.FC<{ periodo: PeriodoContable }> = ({ periodo }) => (
  <motion.div
    initial={{ opacity: 0, y: -8 }}
    animate={{ opacity: 1, y: 0 }}
    className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 dark:from-emerald-700 dark:to-emerald-600 p-5 shadow-lg shadow-emerald-200/40 dark:shadow-emerald-900/30"
  >
    {/* Decoración de fondo */}
    <div className="absolute inset-0 opacity-10">
      <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white" />
      <div className="absolute -right-4 -bottom-10 w-28 h-28 rounded-full bg-white" />
    </div>

    <div className="relative flex items-center justify-between">
      <div className="flex items-center gap-4">
        {/* Indicador pulsante */}
        <div className="relative">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
            <CheckCircleSolid className="h-7 w-7 text-white" />
          </div>
          <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-white" />
          </span>
        </div>

        <div>
          <p className="text-xs font-semibold text-white/70 uppercase tracking-widest mb-0.5">
            Mes Contable Actualmente Abierto
          </p>
          <p className="text-2xl font-bold text-white">
            {periodo.nombre_mes} {periodo.año_fiscal}
          </p>
          <p className="text-xs text-white/70 mt-0.5">
            {periodo.fecha_inicio} — {periodo.fecha_fin}
          </p>
        </div>
      </div>

      {/* Módulos rápidos */}
      <div className="hidden sm:flex flex-col gap-1.5 items-end">
        {periodo.modulos.slice(0, 3).map((m) => (
          <div
            key={m.id_modulo}
            className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/15 text-white text-xs font-medium"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${m.permite_op ? "bg-white" : "bg-white/40"}`}
            />
            {m.nombre_modulo}
          </div>
        ))}
        {periodo.modulos.length > 3 && (
          <p className="text-xs text-white/50">+{periodo.modulos.length - 3} más</p>
        )}
      </div>
    </div>
  </motion.div>
);

// ─── Sin mes activo Banner ────────────────────────────────────────────────────

const SinMesActivoBanner: React.FC = () => (
  <motion.div
    initial={{ opacity: 0, y: -8 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex items-center gap-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40"
  >
    <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
      <ExclamationTriangleIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
    </div>
    <div>
      <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
        No hay un período contable abierto
      </p>
      <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
        Abre un período para permitir el registro de movimientos contables.
      </p>
    </div>
  </motion.div>
);

// ─── Modal de control de módulos ──────────────────────────────────────────────

interface ModulosModalProps {
  periodo:    PeriodoContable | null;
  catalogos:  CatalogosResponse | null;
  isOpen:     boolean;
  onClose:    () => void;
  onSave:     (idPeriodo: number, idModulo: number, idEstado: number) => Promise<void>;
  saving:     boolean;
}

const ModulosModal: React.FC<ModulosModalProps> = ({
  periodo, catalogos, isOpen, onClose, onSave, saving,
}) => {
  const [pendiente, setPendiente] = useState<{ idModulo: number; idEstado: number } | null>(null);

  useEffect(() => {
    if (isOpen) setPendiente(null);
  }, [isOpen, periodo?.id]);

  if (!periodo || !catalogos) return null;

  const puedeEditar =
    periodo.id_estado === ESTADO_PERIODO_ABIERTO ||
    periodo.id_estado === ESTADO_PERIODO_AJUSTE;

  const handleToggleModulo = (modulo: ControlModuloPeriodo) => {
    if (!puedeEditar) return;
    const nuevoEstado = modulo.id_estado === ESTADO_MODULO_ABIERTO
      ? ESTADO_MODULO_CERRADO
      : ESTADO_MODULO_ABIERTO;
    setPendiente({ idModulo: modulo.id_modulo, idEstado: nuevoEstado });
  };

  const handleConfirmar = async () => {
    if (!pendiente || !periodo) return;
    await onSave(periodo.id, pendiente.idModulo, pendiente.idEstado);
    setPendiente(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit   ={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden">

              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <Cog6ToothIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">
                      Control de módulos
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {periodo.nombre_mes} {periodo.año_fiscal}
                      {" · "}
                      <span className={`font-semibold ${
                        getEstadoPeriodoVisual(periodo.id_estado).badge
                          .split(" ").find(c => c.startsWith("text-")) ?? ""
                      }`}>
                        {periodo.estado}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>

              {/* Aviso si no editable */}
              {!puedeEditar && (
                <div className="mx-6 mt-4 flex items-center gap-2.5 p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                  <ExclamationTriangleIcon className="h-4 w-4 text-gray-400 shrink-0" />
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Solo se pueden modificar módulos en períodos con estado <strong>Abierto</strong> o <strong>Ajuste</strong>.
                  </p>
                </div>
              )}

              {/* Lista de módulos */}
              <div className="px-6 py-4 space-y-2 max-h-72 overflow-y-auto">
                {periodo.modulos.map((modulo) => {
                  const estaAbierto = modulo.id_estado === ESTADO_MODULO_ABIERTO;
                  const esPendiente = pendiente?.idModulo === modulo.id_modulo;
                  const estadoPendienteAbierto = esPendiente
                    ? pendiente.idEstado === ESTADO_MODULO_ABIERTO
                    : estaAbierto;

                  return (
                    <div
                      key={modulo.id_modulo}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                        esPendiente
                          ? "border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/10"
                          : "border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                            estadoPendienteAbierto
                              ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300"
                              : "bg-gray-100 dark:bg-gray-700 text-gray-400"
                          }`}
                        >
                          {modulo.codigo_modulo.slice(0, 2)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            {modulo.nombre_modulo}
                          </p>
                          <p className="text-xs text-gray-400">
                            {esPendiente
                              ? (pendiente.idEstado === ESTADO_MODULO_ABIERTO ? "→ Se abrirá" : "→ Se cerrará")
                              : modulo.estado
                            }
                          </p>
                        </div>
                      </div>

                      {/* Toggle */}
                      <button
                        onClick={() => handleToggleModulo(modulo)}
                        disabled={!puedeEditar}
                        className={`relative w-11 h-6 rounded-full transition-all duration-200 ${
                          estadoPendienteAbierto
                            ? "bg-emerald-500"
                            : "bg-gray-200 dark:bg-gray-700"
                        } ${!puedeEditar ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
                        title={puedeEditar ? undefined : "Período no editable"}
                      >
                        <span
                          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
                            estadoPendienteAbierto ? "left-5.5 translate-x-0.5" : "left-0.5"
                          }`}
                          style={{ left: estadoPendienteAbierto ? "calc(100% - 22px)" : "2px" }}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Confirmación de cambio pendiente */}
              <AnimatePresence>
                {pendiente && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border-t border-blue-100 dark:border-blue-900/30"
                  >
                    <div className="px-6 py-4 space-y-3">
                      <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                        Confirma el cambio antes de guardar
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setPendiente(null)}
                          className="flex-1 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        >
                          Descartar
                        </button>
                        <button
                          onClick={handleConfirmar}
                          disabled={saving}
                          className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {saving ? (
                            <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Guardando…</>
                          ) : "Confirmar"}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Footer */}
              {!pendiente && (
                <div className="px-6 pb-5">
                  <button
                    onClick={onClose}
                    className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    Cerrar
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// ─── Tarjeta de período (grilla de 12 meses) ──────────────────────────────────

interface PeriodoCardProps {
  periodo:        PeriodoContable;
  isActing:       boolean;
  catalogos:      CatalogosResponse | null;
  onCambiarEstado:(periodo: PeriodoContable, idEstado: number) => void;
  onGestionarModulos: (periodo: PeriodoContable) => void;
}

const OPCIONES_ESTADO = [
  { id: ESTADO_PERIODO_ABIERTO,   label: "Abrir",    icon: LockOpenIcon,          color: "text-emerald-600 dark:text-emerald-400" },
  { id: ESTADO_PERIODO_CERRADO,   label: "Cerrar",   icon: LockClosedIcon,        color: "text-gray-500 dark:text-gray-400" },
  { id: ESTADO_PERIODO_AJUSTE,    label: "Ajuste",   icon: WrenchScrewdriverIcon, color: "text-amber-600 dark:text-amber-400" },
  { id: ESTADO_PERIODO_BLOQUEADO, label: "Bloquear", icon: NoSymbolIcon,          color: "text-red-600 dark:text-red-400" },
];

const PeriodoCard: React.FC<PeriodoCardProps> = ({
  periodo, isActing, onCambiarEstado, onGestionarModulos,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const visual = getEstadoPeriodoVisual(periodo.id_estado);
  const esAbierto = periodo.id_estado === ESTADO_PERIODO_ABIERTO;

  // Cerrar menú al hacer click fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const modulosAbiertos = periodo.modulos.filter((m) => m.permite_op);

  return (
    <motion.div
      layout
      className={`relative flex flex-col rounded-2xl border p-4 transition-all duration-200 ${visual.bg} ${
        esAbierto ? `ring-2 ${visual.ring}` : ""
      }`}
    >
      {/* Indicador de activo */}
      {esAbierto && (
        <span className="absolute top-3 right-3 flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
        </span>
      )}

      {/* Encabezado */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Mes {periodo.numero_mes}
          </p>
          <p className="text-lg font-bold text-gray-900 dark:text-white leading-tight mt-0.5">
            {periodo.nombre_mes}
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${visual.badge}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${visual.dot}`} />
          {periodo.estado}
        </span>
      </div>

      {/* Rango de fechas */}
      <p className="text-xs text-gray-400 dark:text-gray-500 mb-3 font-mono">
        {periodo.fecha_inicio} → {periodo.fecha_fin}
      </p>

      {/* Módulos mini-badges */}
      <div className="flex flex-wrap gap-1 mb-4">
        {periodo.modulos.map((m) => (
          <span
            key={m.id_modulo}
            title={`${m.nombre_modulo}: ${m.estado}`}
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold transition-opacity ${
              m.permite_op
                ? getModuloBadge("emerald")
                : "bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600"
            }`}
          >
            {m.codigo_modulo.slice(0, 3)}
          </span>
        ))}
      </div>

      {/* Resumen módulos */}
      <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">
        {modulosAbiertos.length}/{periodo.modulos.length} módulos activos
      </p>

      {/* Acciones */}
      <div className="flex gap-2 mt-auto">
        {/* Gestionar módulos */}
        <button
          onClick={() => onGestionarModulos(periodo)}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl
            text-xs font-semibold text-blue-600 dark:text-blue-400
            bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30
            transition-colors border border-blue-100 dark:border-blue-800/40"
        >
          <Cog6ToothIcon className="h-3.5 w-3.5" />
          Módulos
        </button>

        {/* Cambiar estado */}
        <div ref={menuRef} className="relative flex-1">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            disabled={isActing}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl
              text-xs font-semibold text-gray-600 dark:text-gray-400
              bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700
              transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isActing ? (
              <span className="w-3.5 h-3.5 rounded-full border-2 border-gray-300 border-t-gray-600 animate-spin" />
            ) : (
              <>
                Estado
                <ChevronDownIcon className={`h-3 w-3 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
              </>
            )}
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.12 }}
                className="absolute bottom-full mb-1 right-0 w-40 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden z-20"
              >
                {OPCIONES_ESTADO.filter((o) => o.id !== periodo.id_estado).map((op) => {
                  const Icon = op.icon;
                  return (
                    <button
                      key={op.id}
                      onClick={() => {
                        setMenuOpen(false);
                        onCambiarEstado(periodo, op.id);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      <Icon className={`h-3.5 w-3.5 ${op.color}`} />
                      {op.label}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};

// ─── Página principal (autocontenida) ────────────────────────────────────────

const PeriodosContablesPage: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();

  // ── Estado: años fiscales (cargados internamente) ───────────────────────────
  const [años,            setAños]            = useState<AñoFiscal[]>([]);
  const [loadingAños,     setLoadingAños]     = useState(true);
  const [añoSeleccionado, setAñoSeleccionado] = useState<AñoFiscal | null>(null);

  // ── Estado: catálogos y períodos ────────────────────────────────────────────
  const [catalogos,      setCatalogos]      = useState<CatalogosResponse | null>(null);
  const [periodos,       setPeriodos]       = useState<PeriodoContable[]>([]);
  const [isLoading,      setIsLoading]      = useState(false);
  const [isGenerando,    setIsGenerando]    = useState(false);
  const [actingId,       setActingId]       = useState<number | null>(null);
  const [savingModulo,   setSavingModulo]   = useState(false);
  const [periodoModales, setPeriodoModales] = useState<PeriodoContable | null>(null);

  // ── Carga inicial: años fiscales + catálogos en paralelo ───────────────────
  useEffect(() => {
    Promise.all([GetAñosFiscalesApi(), GetCatalogosPeriodosApi()])
      .then(([añosData, catalogosData]) => {
        setAños(añosData);
        setCatalogos(catalogosData);
        // Seleccionar automáticamente el año abierto, o el primero de la lista
        const abierto = añosData.find((a) => a.id_estado === ESTADO_ABIERTO);
        setAñoSeleccionado(abierto ?? añosData[0] ?? null);
      })
      .catch(() => showToast("error", "Error", "No se pudieron cargar los años fiscales."))
      .finally(() => setLoadingAños(false));
  }, [showToast]);

  // ── Cargar períodos al cambiar el año seleccionado ─────────────────────────
  const fetchPeriodos = useCallback(async (idAño: number) => {
    setIsLoading(true);
    try {
      const data = await GetPeriodosPorAñoApi(idAño);
      setPeriodos(data);
    } catch {
      showToast("error", "Error", "No se pudieron cargar los períodos contables.");
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (añoSeleccionado !== null) {
      fetchPeriodos(añoSeleccionado.id);
    }
  }, [añoSeleccionado, fetchPeriodos]);

  // ── Generar 12 períodos ────────────────────────────────────────────────────
  const handleGenerar = async () => {
    if (!añoSeleccionado) return;
    setIsGenerando(true);
    try {
      const data = await GenerarPeriodosApi({ id_año_fiscal: añoSeleccionado.id });
      setPeriodos(data);
      showToast("success", "¡Períodos generados!", "Los 12 meses contables fueron creados exitosamente.");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast("error", "Error", msg ?? "No se pudieron generar los períodos.");
    } finally {
      setIsGenerando(false);
    }
  };

  // ── Cambiar estado de período ──────────────────────────────────────────────
  const handleCambiarEstado = async (periodo: PeriodoContable, idEstado: number) => {
    setActingId(periodo.id);
    try {
      await UpdateEstadoPeriodoApi(periodo.id, { id_estado: idEstado });
      showToast("success", "Estado actualizado", `${periodo.nombre_mes} → ${
        OPCIONES_ESTADO.find((o) => o.id === idEstado)?.label ?? ""
      }`);
      if (añoSeleccionado) await fetchPeriodos(añoSeleccionado.id);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast("error", "Error", msg ?? "No se pudo cambiar el estado.");
    } finally {
      setActingId(null);
    }
  };

  // ── Cambiar estado de módulo ───────────────────────────────────────────────
  const handleCambiarEstadoModulo = async (
    idPeriodo: number,
    idModulo:  number,
    idEstado:  number,
  ) => {
    setSavingModulo(true);
    try {
      const updated = await UpdateEstadoModuloPeriodoApi(idPeriodo, idModulo, {
        id_estado_modulo: idEstado,
      });
      setPeriodos((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setPeriodoModales(updated);
      showToast("success", "Módulo actualizado", "El estado del módulo fue cambiado exitosamente.");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      showToast("error", "Error", msg ?? "No se pudo cambiar el estado del módulo.");
    } finally {
      setSavingModulo(false);
    }
  };

  // ── Derivados ──────────────────────────────────────────────────────────────
  const periodoAbierto  = periodos.find((p) => p.id_estado === ESTADO_PERIODO_ABIERTO);
  const totalAbiertos   = periodos.filter((p) => p.id_estado === ESTADO_PERIODO_ABIERTO).length;
  const totalCerrados   = periodos.filter((p) => p.id_estado === ESTADO_PERIODO_CERRADO).length;
  const tienePeriodos   = periodos.length > 0;
  const primerSemestre  = periodos.filter((p) => p.numero_mes <= 6);
  const segundoSemestre = periodos.filter((p) => p.numero_mes > 6);

  return (
    <>
      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={5000}
      />

      <ModulosModal
        periodo={periodoModales}
        catalogos={catalogos}
        isOpen={periodoModales !== null}
        onClose={() => setPeriodoModales(null)}
        onSave={handleCambiarEstadoModulo}
        saving={savingModulo}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        {/* Header */}
        <PageHeader
          title="Períodos Contables"
          subtitle="Gestiona los meses contables, su estado y el control operacional por módulo"
        />

        {/* Selector de año fiscal */}
        <Card className="px-5 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
              <CalendarDaysIcon className="h-4 w-4 text-blue-500" />
              Año fiscal:
            </div>

            {loadingAños ? (
              <div className="flex gap-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="w-16 h-8 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 flex-1">
                {años.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setAñoSeleccionado(a)}
                    className={`px-4 py-1.5 rounded-xl text-sm font-bold transition-all ${
                      añoSeleccionado?.id === a.id
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-200 dark:shadow-blue-900"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
                    }`}
                  >
                    {a.year}
                    {a.id_estado === ESTADO_ABIERTO && (
                      <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 align-middle" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Botón generar — solo si no hay períodos aún */}
            {añoSeleccionado && !tienePeriodos && !isLoading && (
              <button
                onClick={handleGenerar}
                disabled={isGenerando}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 shadow-sm"
              >
                {isGenerando ? (
                  <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Generando…</>
                ) : (
                  <><SparklesIcon className="h-4 w-4" />Generar 12 períodos</>
                )}
              </button>
            )}
          </div>
        </Card>

        {/* Banner mes activo */}
        {!isLoading && tienePeriodos && (
          periodoAbierto
            ? <MesActivoBanner periodo={periodoAbierto} />
            : <SinMesActivoBanner />
        )}

        {/* Cards de resumen */}
        {tienePeriodos && !isLoading && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Total meses", value: String(periodos.length),               color: "text-gray-900 dark:text-white" },
              { label: "Mes abierto", value: periodoAbierto?.nombre_mes ?? "—",     color: "text-emerald-600 dark:text-emerald-400" },
              { label: "Cerrados",    value: String(totalCerrados),                 color: "text-gray-700 dark:text-gray-300" },
              { label: "Sin abrir",   value: String(12 - totalAbiertos - totalCerrados), color: "text-gray-500 dark:text-gray-400" },
            ].map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="px-4 py-3">
                  <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                    {card.label}
                  </p>
                  <p className={`text-2xl font-bold mt-0.5 tabular-nums ${card.color}`}>
                    {card.value}
                  </p>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* Cargando períodos */}
        {isLoading && (
          <div className="flex flex-col items-center gap-3 py-20">
            <div className="w-8 h-8 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
            <p className="text-sm text-gray-400">Cargando períodos contables…</p>
          </div>
        )}

        {/* Sin períodos generados aún */}
        {!isLoading && añoSeleccionado !== null && !tienePeriodos && (
          <Card className="py-16">
            <div className="flex flex-col items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <CalendarDaysIcon className="h-7 w-7 text-gray-400" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  No hay períodos generados para {añoSeleccionado.year}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Genera los 12 meses contables para comenzar a operar.
                </p>
              </div>
              <button
                onClick={handleGenerar}
                disabled={isGenerando}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
              >
                <SparklesIcon className="h-4 w-4" />
                Generar 12 períodos
              </button>
            </div>
          </Card>
        )}

        {/* Sin años fiscales disponibles */}
        {!loadingAños && años.length === 0 && (
          <Card className="py-12">
            <div className="text-center space-y-2">
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                No hay años fiscales disponibles
              </p>
              <p className="text-xs text-gray-400">
                Crea un año fiscal primero desde el módulo de Años Fiscales.
              </p>
            </div>
          </Card>
        )}

        {/* Grilla calendario semestral */}
        {!isLoading && tienePeriodos && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3 px-1">
                Primer Semestre · Enero – Junio
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {primerSemestre.map((p, i) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <PeriodoCard
                      periodo={p}
                      isActing={actingId === p.id}
                      catalogos={catalogos}
                      onCambiarEstado={handleCambiarEstado}
                      onGestionarModulos={setPeriodoModales}
                    />
                  </motion.div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3 px-1">
                Segundo Semestre · Julio – Diciembre
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {segundoSemestre.map((p, i) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <PeriodoCard
                      periodo={p}
                      isActing={actingId === p.id}
                      catalogos={catalogos}
                      onCambiarEstado={handleCambiarEstado}
                      onGestionarModulos={setPeriodoModales}
                    />
                  </motion.div>
                ))}
              </div>
            </div>

            <Card className="px-5 py-3">
              <div className="flex flex-wrap gap-4 items-center">
                <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                  Leyenda
                </p>
                {Object.values(ESTADO_PERIODO_VISUAL).map((v) => (
                  <div key={v.label} className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${v.dot}`} />
                    <span className="text-xs text-gray-500 dark:text-gray-400">{v.label}</span>
                  </div>
                ))}
                <p className="text-xs text-gray-400 dark:text-gray-500 ml-auto">
                  Solo puede existir{" "}
                  <span className="font-semibold text-gray-500 dark:text-gray-400">un mes Abierto</span>
                  {" "}a la vez por año fiscal.
                </p>
              </div>
            </Card>
          </div>
        )}
      </motion.div>
    </>
  );
};

export default PeriodosContablesPage;