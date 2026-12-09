import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  XMarkIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  UserPlusIcon,
  ExclamationCircleIcon,
  TrashIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";

import DataTable from "@/shared/components/common/dataTable";
import { searchGeneralApi } from "../../../../core/search/search.api";
import { AsignarHorarioApi, GetAsignacionesHorarioApi, DeleteAsignacionApi } from "../api";
import { EmpleadoSearchResult, AsignacionHorarioResponse } from "../types";

// ─── Clases reutilizables ─────────────────────────────────────────────────────
const inputCls = [
  "w-full h-9 px-3 text-sm rounded-lg transition-colors",
  "border border-gray-300 dark:border-gray-700",
  "bg-gray-50 dark:bg-gray-800",
  "text-gray-800 dark:text-gray-200",
  "placeholder-gray-400 dark:placeholder-gray-600",
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400",
].join(" ");

const labelCls = "text-xs font-medium text-gray-600 dark:text-gray-400";

// ─── Props ────────────────────────────────────────────────────────────────────
interface ModalAsignacionProps {
  idHorario:     number;
  nombreHorario: string;
  onClose:       () => void;
  onSuccess:     () => void;
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
type Tab = "asignar" | "asignados";

// ─── Componente ───────────────────────────────────────────────────────────────
const ModalAsignacion: React.FC<ModalAsignacionProps> = ({
  idHorario,
  nombreHorario,
  onClose,
  onSuccess,
}) => {
  const [tab, setTab] = useState<Tab>("asignados");

  // ── Tab: asignar ──────────────────────────────────────────────
  const [busqueda,      setBusqueda]      = useState("");
  const [resultados,    setResultados]    = useState<EmpleadoSearchResult[]>([]);
  const [buscando,      setBuscando]      = useState(false);
  const [hasBuscado,    setHasBuscado]    = useState(false);
  const [seleccionado,  setSeleccionado]  = useState<EmpleadoSearchResult | null>(null);
  const [fechaInicio,   setFechaInicio]   = useState(new Date().toISOString().split("T")[0]);
  const [observaciones, setObservaciones] = useState("");
  const [guardando,     setGuardando]     = useState(false);
  const [errorMsg,      setErrorMsg]      = useState("");

  // ── Tab: asignados ────────────────────────────────────────────
  const [asignados,       setAsignados]       = useState<AsignacionHorarioResponse[]>([]);
  const [cargandoLista,   setCargandoLista]   = useState(false);
  const [eliminandoID,    setEliminandoID]    = useState<number | null>(null);
  const [errorLista,      setErrorLista]      = useState("");

  // ── Carga inicial de asignados ────────────────────────────────
  const fetchAsignados = async () => {
    setCargandoLista(true);
    setErrorLista("");
    try {
      const res = await GetAsignacionesHorarioApi(idHorario);
      setAsignados(Array.isArray(res.data) ? res.data : []);
    } catch {
      setErrorLista("No se pudieron cargar las asignaciones");
    } finally {
      setCargandoLista(false);
    }
  };

  useEffect(() => { fetchAsignados(); }, [idHorario]);

  // ── Eliminar asignación ───────────────────────────────────────
  const handleEliminar = async (asignacion: AsignacionHorarioResponse) => {
    setEliminandoID(asignacion.id);
    setErrorLista("");
    try {
      await DeleteAsignacionApi(asignacion.id);
      await fetchAsignados();
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.detalle ||
        "Error al eliminar la asignación";
      setErrorLista(msg);
    } finally {
      setEliminandoID(null);
    }
  };

  // ── Búsqueda de empleados ─────────────────────────────────────
  const normalizeResults = (raw: any): EmpleadoSearchResult[] => {
    if (!raw) return [];
    if (Array.isArray(raw.data)) return raw.data;
    if (Array.isArray(raw))      return raw;
    for (const key of ["results", "items", "records", "list"]) {
      if (Array.isArray(raw[key])) return raw[key];
    }
    return [];
  };

  const handleBuscar = async () => {
    const term = busqueda.trim();
    if (term.length < 2) return;
    setBuscando(true);
    setResultados([]);
    setErrorMsg("");
    try {
      const res = await searchGeneralApi({ filters: {}, nombre_codigo: term, operacion: 5 });
      setResultados(normalizeResults(res));
      setHasBuscado(true);
    } catch {
      setResultados([]);
    } finally {
      setBuscando(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleBuscar();
  };

  const handleSeleccionar = (empleado: EmpleadoSearchResult) => {
    setSeleccionado(empleado);
    setResultados([]);
    setBusqueda("");
    setHasBuscado(false);
    setErrorMsg("");
  };

  // ── Confirmar asignación ──────────────────────────────────────
  const handleAsignar = async () => {
    if (!seleccionado) { setErrorMsg("Debes seleccionar un empleado"); return; }
    if (!fechaInicio)  { setErrorMsg("Debes indicar la fecha de inicio"); return; }
    setGuardando(true);
    setErrorMsg("");
    try {
      const fechaISO = new Date(fechaInicio + "T00:00:00").toISOString().split("T")[0];
      await AsignarHorarioApi({
        id_horario:    idHorario,
        id_tercero:    seleccionado.id_tercero ?? (seleccionado as any).id,
        fecha_inicio:  fechaISO,
        observaciones: observaciones || undefined,
      });
      // Limpiar form, recargar lista y cambiar al tab de asignados
      setSeleccionado(null);
      setObservaciones("");
      setFechaInicio(new Date().toISOString().split("T")[0]);
      await fetchAsignados();
      setTab("asignados");
      onSuccess();
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.detalle ||
        "Error al registrar la asignación";
      setErrorMsg(msg);
    } finally {
      setGuardando(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <AnimatePresence>
      <motion.div
        key="overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          key="panel"
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1,    y: 0  }}
          exit={{   opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden"
        >
          {/* ── Header ─────────────────────────────────────────── */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                <UserPlusIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                  Gestión de asignaciones
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">
                  Horario: <span className="font-medium text-gray-700 dark:text-gray-300">{nombreHorario}</span>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>

          {/* ── Tabs ───────────────────────────────────────────── */}
          <div className="flex border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
            <button
              onClick={() => setTab("asignados")}
              className={`flex items-center gap-1.5 px-5 py-3 text-xs font-semibold border-b-2 transition-colors ${
                tab === "asignados"
                  ? "border-blue-500 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              }`}
            >
              <UsersIcon className="w-3.5 h-3.5" />
              Asignados
              {asignados.length > 0 && (
                <span className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-full text-xs">
                  {asignados.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setTab("asignar")}
              className={`flex items-center gap-1.5 px-5 py-3 text-xs font-semibold border-b-2 transition-colors ${
                tab === "asignar"
                  ? "border-blue-500 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              }`}
            >
              <UserPlusIcon className="w-3.5 h-3.5" />
              Asignar nuevo
            </button>
          </div>

          {/* ── Body ───────────────────────────────────────────── */}
          <div className="p-6">

            {/* ── TAB: Asignados actuales ── */}
            {tab === "asignados" && (
              <div className="space-y-3">
                {errorLista && (
                  <p className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1.5">
                    <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" />
                    {errorLista}
                  </p>
                )}
                <DataTable
                  columns={[
                    {
                      key: "numero_documento",
                      label: "Documento",
                      render: (value: string) => (
                        <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs font-mono">
                          {value || "—"}
                        </span>
                      ),
                    },
                    {
                      key: "nombre_tercero",
                      label: "Empleado",
                      render: (value: string) => (
                        <span className="text-sm font-medium text-gray-800 dark:text-gray-100">
                          {value || "—"}
                        </span>
                      ),
                    },
                    {
                      key: "fecha_inicio",
                      label: "Desde",
                      render: (value: string) => (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {value ? new Date(value + "T00:00:00").toLocaleDateString("es-CO") : "—"}
                        </span>
                      ),
                    },
                  ]}
                  data={asignados}
                  isLoading={cargandoLista}
                  emptyMessage="No hay empleados asignados a este horario"
                  showPagination={asignados.length > 5}
                  itemsPerPage={5}
                  pageSizeOptions={[5, 10]}
                  actions={[
                    {
                      label:   "Eliminar",
                      icon:    TrashIcon,
                      variant: "danger",
                      onClick: handleEliminar,
                    },
                  ]}
                />
              </div>
            )}

            {/* ── TAB: Asignar nuevo ── */}
            {tab === "asignar" && (
              <div className="space-y-5">

                {/* Empleado seleccionado */}
                <AnimatePresence>
                  {seleccionado && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="flex items-center justify-between px-4 py-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        <CheckCircleIcon className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-green-800 dark:text-green-300">
                            {seleccionado.nombre}
                          </p>
                          <p className="text-xs text-green-600 dark:text-green-500">
                            Doc: {seleccionado.numero_documento}
                            {seleccionado.cargo && ` · ${seleccionado.cargo}`}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setSeleccionado(null)}
                        className="text-xs text-green-600 dark:text-green-400 hover:underline"
                      >
                        Cambiar
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Búsqueda */}
                {!seleccionado && (
                  <div className="space-y-2">
                    <label className={labelCls}>Buscar empleado</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Nombre o número de documento..."
                        className={inputCls}
                      />
                      <button
                        onClick={handleBuscar}
                        disabled={buscando || busqueda.trim().length < 2}
                        className="h-9 px-4 flex items-center gap-1.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {buscando
                          ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          : <MagnifyingGlassIcon className="w-3.5 h-3.5" />}
                        Buscar
                      </button>
                    </div>

                    <AnimatePresence>
                      {(hasBuscado || buscando) && (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden"
                        >
                          <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                              {buscando ? "Buscando..."
                                : resultados.length === 0 ? "Sin resultados"
                                : `${resultados.length} resultado${resultados.length !== 1 ? "s" : ""}`}
                            </p>
                            <button
                              onClick={() => { setResultados([]); setBusqueda(""); setHasBuscado(false); }}
                              className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors flex items-center gap-1"
                            >
                              <XMarkIcon className="w-3.5 h-3.5" />
                              Cerrar
                            </button>
                          </div>
                          <div className="bg-white dark:bg-gray-900 max-h-44 overflow-y-auto">
                            <DataTable
                              columns={[
                                { key: "numero_documento", label: "Documento" },
                                { key: "nombre",           label: "Nombre"    },
                              ]}
                              data={resultados}
                              isLoading={buscando}
                              emptyMessage="No se encontraron empleados"
                              showPagination={resultados.length > 5}
                              itemsPerPage={5}
                              pageSizeOptions={[5, 10]}
                              actions={[
                                {
                                  label:   "Seleccionar",
                                  variant: "primary",
                                  icon:    CheckCircleIcon,
                                  onClick: (row: any) => handleSeleccionar(row),
                                },
                              ]}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* Fecha inicio */}
                <div className="space-y-1">
                  <label className={labelCls}>Fecha de inicio <span className="text-red-400">*</span></label>
                  <input
                    type="date"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                    className={inputCls}
                  />
                </div>

                {/* Observaciones */}
                <div className="space-y-1">
                  <label className={labelCls}>Observaciones</label>
                  <textarea
                    rows={2}
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Notas sobre la asignación..."
                    className={[inputCls, "h-auto py-2 resize-none"].join(" ")}
                  />
                </div>

                {/* Error */}
                <AnimatePresence>
                  {errorMsg && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1.5"
                    >
                      <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" />
                      {errorMsg}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* ── Footer ─────────────────────────────────────────── */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
            <button
              onClick={onClose}
              className="h-9 px-4 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              Cerrar
            </button>
            {tab === "asignar" && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleAsignar}
                disabled={guardando || !seleccionado}
                className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                {guardando
                  ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <UserPlusIcon className="w-4 h-4" />}
                {guardando ? "Asignando..." : "Confirmar asignación"}
              </motion.button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ModalAsignacion;