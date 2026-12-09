import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  LockClosedIcon,
  LockOpenIcon,
  CalendarDaysIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";

import Toast, { useToast }   from "@/shared/components/common/toast";
import PageHeader             from "@/shared/components/common/pageHeader";
import Card                   from "@/shared/components/ui/Card";
import {
  CreateAñoFiscalApi,
  GetAñosFiscalesApi,
  UpdateEstadoAñoFiscalApi,
} from "./api";
import {
  AñoFiscal,
  ESTADO_ABIERTO,
  ESTADO_CERRADO,
} from "./type";

// ─── Constantes de presentación ───────────────────────────────────────────────

const AÑO_ACTUAL = new Date().getFullYear();

// Mapeo id_estado → estilos visuales.
// Se extiende fácilmente si se agregan nuevos estados al catálogo.
const ESTADO_VISUAL: Record<number, { label: string; badge: string; dot: string }> = {
  [ESTADO_ABIERTO]: {
    label: "Abierto",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
    dot:   "bg-emerald-500",
  },
  [ESTADO_CERRADO]: {
    label: "Cerrado",
    badge: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
    dot:   "bg-gray-400",
  },
};

// Fallback para estados desconocidos (ej: nuevos que aún no tienen visual)
const ESTADO_VISUAL_DEFAULT = {
  label: "Desconocido",
  badge: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  dot:   "bg-yellow-400",
};

const getEstadoVisual = (idEstado: number) =>
  ESTADO_VISUAL[idEstado] ?? ESTADO_VISUAL_DEFAULT;

// ─── Modal de creación ────────────────────────────────────────────────────────

interface CreateModalProps {
  isOpen:    boolean;
  isLoading: boolean;
  onClose:   () => void;
  onSubmit:  (year: number) => void;
}

const CreateModal: React.FC<CreateModalProps> = ({
  isOpen, isLoading, onClose, onSubmit,
}) => {
  const [year, setYear]     = useState<string>(String(AÑO_ACTUAL));
  const inputRef            = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setYear(String(AÑO_ACTUAL));
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  const handleSubmit = () => {
    const parsed = parseInt(year, 10);
    if (!parsed || parsed < 1900 || parsed > 2200) return;
    onSubmit(parsed);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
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
            onKeyDown={(e) => {
              if (e.key === "Enter")  handleSubmit();
              if (e.key === "Escape") onClose();
            }}
          >
            <div className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden">

              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <CalendarDaysIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">
                      Nuevo año fiscal
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Se creará en estado Cerrado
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

              {/* Cuerpo */}
              <div className="px-6 pb-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Año fiscal
                  </label>
                  <input
                    ref={inputRef}
                    type="number"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    min={1900} max={2200}
                    placeholder={String(AÑO_ACTUAL)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700
                      bg-white dark:bg-gray-800 text-gray-900 dark:text-white
                      text-sm font-mono font-semibold tracking-wider
                      focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400
                      transition-all placeholder-gray-300 dark:placeholder-gray-600"
                  />
                </div>

                {/* Aviso */}
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/40">
                  <ExclamationTriangleIcon className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-amber-700 dark:text-amber-300 leading-snug">
                    Para registrar movimientos contables deberás abrir el año fiscal
                    después de crearlo.
                  </p>
                </div>

                {/* Botones */}
                <div className="flex gap-2.5">
                  <button
                    onClick={onClose}
                    disabled={isLoading}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700
                      text-sm font-semibold text-gray-600 dark:text-gray-400
                      hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors
                      disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={isLoading}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700
                      text-sm font-semibold text-white shadow-sm shadow-blue-200
                      transition-colors disabled:opacity-50 disabled:cursor-not-allowed
                      flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <>
                        <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                        Creando…
                      </>
                    ) : "Crear año fiscal"}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// ─── Fila de tabla ────────────────────────────────────────────────────────────

interface AñoFiscalRowProps {
  af:       AñoFiscal;
  isActing: boolean;
  onAbrir:  (af: AñoFiscal) => void;
  onCerrar: (af: AñoFiscal) => void;
}

const AñoFiscalRow: React.FC<AñoFiscalRowProps> = ({
  af, isActing, onAbrir, onCerrar,
}) => {
  const visual   = getEstadoVisual(af.id_estado);
  const isAbierto = af.id_estado === ESTADO_ABIERTO;

  return (
    <motion.tr
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors"
    >
      {/* Año */}
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className={`w-2 h-2 rounded-full shrink-0 ${visual.dot} ${isAbierto ? "animate-pulse" : ""}`} />
          <span className="text-base font-bold font-mono text-gray-900 dark:text-white tracking-tight">
            {af.year}
          </span>
          {af.year === AÑO_ACTUAL && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              AÑO ACTUAL
            </span>
          )}
        </div>
      </td>

      {/* Estado — nombre viene del JOIN en el backend */}
      <td className="px-6 py-4">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${visual.badge}`}>
          {isAbierto
            ? <LockOpenIcon   className="h-3.5 w-3.5" />
            : <LockClosedIcon className="h-3.5 w-3.5" />
          }
          {af.estado}
        </span>
      </td>

      {/* Fechas */}
      <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 tabular-nums">
        {af.created_at}
      </td>
      <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 tabular-nums">
        {af.updated_at}
      </td>

      {/* Acción */}
      <td className="px-6 py-4">
        {isAbierto ? (
          <button
            onClick={() => onCerrar(af)}
            disabled={isActing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold
              bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700
              text-gray-600 dark:text-gray-400 transition-colors
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <LockClosedIcon className="h-3.5 w-3.5" />
            Cerrar
          </button>
        ) : (
          <button
            onClick={() => onAbrir(af)}
            disabled={isActing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold
              bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50
              text-emerald-700 dark:text-emerald-300 transition-colors
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <LockOpenIcon className="h-3.5 w-3.5" />
            Abrir
          </button>
        )}
      </td>
    </motion.tr>
  );
};

// ─── Página principal ─────────────────────────────────────────────────────────

const AñosFiscalesPage: React.FC = () => {
  const [años,       setAños]       = useState<AñoFiscal[]>([]);
  const [isLoading,  setIsLoading]  = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [actingId,   setActingId]   = useState<number | null>(null);
  const [showModal,  setShowModal]  = useState(false);
  const { toast, showToast, hideToast } = useToast();

  // ── Carga ──────────────────────────────────────────────────────────────────
  const fetchAños = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await GetAñosFiscalesApi();
      setAños(data);
    } catch {
      showToast("error", "Error", "No se pudieron cargar los años fiscales.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchAños(); }, [fetchAños]);

  // ── Crear ──────────────────────────────────────────────────────────────────
  const handleCreate = async (year: number) => {
    try {
      setIsCreating(true);
      await CreateAñoFiscalApi({ year });
      setShowModal(false);
      showToast("success", "¡Creado!", `Año fiscal ${year} registrado exitosamente.`);
      await fetchAños();
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo crear el año fiscal.");
    } finally {
      setIsCreating(false);
    }
  };

  // ── Cambiar estado ─────────────────────────────────────────────────────────
  const handleCambiarEstado = async (af: AñoFiscal, idEstado: number) => {
    try {
      setActingId(af.id);
      await UpdateEstadoAñoFiscalApi(af.id, { id_estado: idEstado });
      const accion = idEstado === ESTADO_ABIERTO ? "abierto" : "cerrado";
      showToast(
        "success",
        idEstado === ESTADO_ABIERTO ? "¡Año fiscal abierto!" : "Año fiscal cerrado",
        `El año fiscal ${af.year} fue ${accion} exitosamente.`
      );
      await fetchAños(); // refetch para reflejar cierre automático de otros años
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo cambiar el estado.");
    } finally {
      setActingId(null);
    }
  };

  // ── Stats ──────────────────────────────────────────────────────────────────
  const añoAbierto  = años.find((a) => a.id_estado === ESTADO_ABIERTO);
  const totalAbiertos = años.filter((a) => a.id_estado === ESTADO_ABIERTO).length;
  const totalCerrados = años.filter((a) => a.id_estado === ESTADO_CERRADO).length;

  // ── Render ─────────────────────────────────────────────────────────────────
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

      <CreateModal
        isOpen={showModal}
        isLoading={isCreating}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreate}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        {/* Header */}
        <PageHeader
          title="Años Fiscales"
          subtitle="Gestiona las vigencias contables y su estado de apertura"
          actions={[{
            label:   "Nuevo año fiscal",
            icon:    PlusIcon,
            onClick: () => setShowModal(true),
            variant: "primary",
          }]}
        />

        {/* Cards de resumen */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              label: "Total años fiscales",
              value: String(años.length),
              color: "text-gray-900 dark:text-white",
              sub:   null,
            },
            {
              label: "Año fiscal activo",
              value: añoAbierto ? String(añoAbierto.year) : "—",
              color: "text-emerald-600 dark:text-emerald-400",
              sub:   totalAbiertos === 0 ? "Sin año fiscal abierto" : null,
            },
            {
              label: "Años cerrados",
              value: String(totalCerrados),
              color: "text-gray-900 dark:text-white",
              sub:   null,
            },
          ].map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="px-5 py-4">
                <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                  {card.label}
                </p>
                <p className={`text-3xl font-bold mt-1 tabular-nums ${card.color}`}>
                  {card.value}
                </p>
                {card.sub && (
                  <p className="text-xs text-amber-500 mt-1">{card.sub}</p>
                )}
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tabla */}
        <Card className="overflow-hidden">

          {/* Barra superior */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Historial de años fiscales
            </h2>
            {añoAbierto && (
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircleIcon className="h-4 w-4" />
                Año activo: <span className="font-bold ml-1">{añoAbierto.year}</span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/60">
                  {["Año", "Estado", "Creado", "Última actualización", "Acciones"].map((h) => (
                    <th key={h}
                      className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {/* Carga */}
                {isLoading && (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
                        <p className="text-sm text-gray-400">Cargando años fiscales…</p>
                      </div>
                    </td>
                  </tr>
                )}

                {/* Vacío */}
                {!isLoading && años.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                          <CalendarDaysIcon className="h-6 w-6 text-gray-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            No hay años fiscales registrados
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            Crea el primer año fiscal para comenzar.
                          </p>
                        </div>
                        <button
                          onClick={() => setShowModal(true)}
                          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl
                            text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                        >
                          <PlusIcon className="h-4 w-4" />
                          Nuevo año fiscal
                        </button>
                      </div>
                    </td>
                  </tr>
                )}

                {/* Datos */}
                {!isLoading && años.map((af) => (
                  <AñoFiscalRow
                    key={af.id}
                    af={af}
                    isActing={actingId === af.id}
                    onAbrir={(a)  => handleCambiarEstado(a, ESTADO_ABIERTO)}
                    onCerrar={(a) => handleCambiarEstado(a, ESTADO_CERRADO)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer informativo */}
          {años.length > 0 && (
            <div className="px-6 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
              <p className="text-xs text-gray-400 dark:text-gray-500">
                Solo puede existir{" "}
                <span className="font-semibold text-gray-500 dark:text-gray-400">un año fiscal Abierto</span>
                {" "}a la vez. Al abrir uno, cualquier otro abierto se cerrará automáticamente.
              </p>
            </div>
          )}
        </Card>
      </motion.div>
    </>
  );
};

export default AñosFiscalesPage;