import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MagnifyingGlassIcon,
  PlusIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";

import DataTable, { TableColumn } from "../../../shared/components/common/dataTable";
import { searchArticulosApi } from "./search.api";
import { ExistenciaArticuloApi } from "../movimientos/entradas/api";
import { ArticuloExistencia, RefImpuesto } from "../movimientos/entradas/type";

// ─── Tipos ────────────────────────────────────────────────────
export interface ArticuloLineaDetalle {
  id_articulo:    number;
  codigo:         string;
  nombre:         string;
  unidad_medida:  string;
  marca:          string;
  lote:           string;
  cantidad:       number;
  valor_unitario: number;
  id_impuesto?:   number;
  observacion:    string;
  // Calculados para mostrar en tabla
  _subtotal:      number;
  _valor_imp:     number;
  _total:         number;
}

interface ArticuloSearchPanelProps {
  /** ID de la bodega seleccionada en la cabecera — para consultar existencia */
  idBodega:    number;
  /** Lista de impuestos para el select */
  impuestos:   RefImpuesto[];
  /** Callback cuando el usuario presiona "Agregar" con una línea válida */
  onAgregar:   (linea: ArticuloLineaDetalle) => void;
  /** Si true deshabilita el panel (ej: no se ha seleccionado bodega aún) */
  disabled?:   boolean;
  /**
   * Modo traslado: al seleccionar artículo llama onAgregar inmediatamente
   * sin mostrar campos de precio/impuesto/marca/lote/cantidad
   */
  modoTraslado?: boolean;
}

// ─── Clases base ──────────────────────────────────────────────
const inputCls = [
  "w-full h-9 px-3 text-sm rounded-lg transition-colors",
  "border border-gray-300 dark:border-gray-700",
  "bg-gray-50 dark:bg-gray-800",
  "text-gray-800 dark:text-gray-200",
  "placeholder-gray-400 dark:placeholder-gray-600",
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400",
  "disabled:opacity-50 disabled:cursor-not-allowed",
].join(" ");

const labelCls = "text-xs font-medium text-gray-600 dark:text-gray-400";

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency", currency: "COP", minimumFractionDigits: 0,
  }).format(v);

// ─── Columnas del DataTable de resultados ─────────────────────
const columnsResultados: TableColumn[] = [
  { key: "codigo", label: "Código" },
  { key: "nombre", label: "Artículo" },
  { key: "unidad_medida", label: "Unidad" },
  { key: "grupo_articulo", label: "Grupo" },
];

// ─── Componente ───────────────────────────────────────────────
export const ArticuloSearchPanel: React.FC<ArticuloSearchPanelProps> = ({
  idBodega,
  impuestos,
  onAgregar,
  disabled = false,
  modoTraslado = false,
}) => {

  // ── Estado de búsqueda ────────────────────────────────────────
  const [termino,       setTermino]       = useState("");
  const [resultados,    setResultados]    = useState<any[]>([]);
  const [buscando,      setBuscando]      = useState(false);
  const [hasBuscado,    setHasBuscado]    = useState(false);

  // ── Artículo seleccionado ─────────────────────────────────────
  const [articulo,      setArticulo]      = useState<any | null>(null);
  const [existencia,    setExistencia]    = useState<ArticuloExistencia | null>(null);

  // ── Campos del detalle ────────────────────────────────────────
  const [marca,         setMarca]         = useState("");
  const [lote,          setLote]          = useState("");
  const [cantidad,      setCantidad]      = useState<number | "">("");
  const [valorUnitario, setValorUnitario] = useState<number | "">("");
  const [idImpuesto,    setIdImpuesto]    = useState<number | undefined>();
  const [obsLinea,      setObsLinea]      = useState("");

  // ── Error de validación de línea ──────────────────────────────
  const [errorLinea,    setErrorLinea]    = useState("");

  // ── Buscar artículos ──────────────────────────────────────────
  const handleBuscar = useCallback(async () => {
    const term = termino.trim();
    if (term.length < 2) return;
    setBuscando(true);
    setResultados([]);
    setHasBuscado(false);
    try {
      const res = await searchArticulosApi(term);
      // res ya es { data: [...] } — el array está en res.data
      setResultados(Array.isArray(res.data) ? res.data : []);
      setHasBuscado(true);
    } catch {
      setResultados([]);
      setHasBuscado(true);
    } finally {
      setBuscando(false);
    }
  }, [termino]);

  // ── Seleccionar artículo ──────────────────────────────────────
  const handleSeleccionar = useCallback(async (row: any) => {
    setResultados([]);
    setHasBuscado(false);
    setTermino("");
    setErrorLinea("");

    // modoTraslado: solo notifica la selección y limpia — el padre maneja lotes/cantidad
    if (modoTraslado) {
      onAgregar({
        id_articulo:    row.id,
        codigo:         row.codigo,
        nombre:         row.nombre,
        unidad_medida:  row.unidad_medida || "",
        marca:          "",
        lote:           "",
        cantidad:       0,
        valor_unitario: 0,
        id_impuesto:    undefined,
        observacion:    "",
        _subtotal:      0,
        _valor_imp:     0,
        _total:         0,
      });
      return; // no setea articulo ni muestra formulario
    }

    // Modo normal: muestra chip + formulario de precio
    setArticulo(row);
    if (idBodega) {
      try {
        const ex = await ExistenciaArticuloApi(row.id, idBodega);
        setExistencia(ex);
        if (ex?.costo_promedio > 0) {
          setValorUnitario(ex.costo_promedio);
        }
      } catch {
        setExistencia(null);
      }
    }
  }, [idBodega, modoTraslado, onAgregar]);

  // ── Limpiar selección ─────────────────────────────────────────
  const handleLimpiar = () => {
    setArticulo(null);
    setExistencia(null);
    setTermino("");
    setResultados([]);
    setHasBuscado(false);
    setMarca(""); setLote("");
    setCantidad(""); setValorUnitario("");
    setIdImpuesto(undefined); setObsLinea("");
    setErrorLinea("");
  };

  // ── Calcular totales del panel ────────────────────────────────
  const cant = Number(cantidad)      || 0;
  const val  = Number(valorUnitario) || 0;
  const sub  = cant * val;
  const imp  = impuestos.find(i => i.id === idImpuesto);
  const vImp = imp ? sub * (imp.porcentaje / 100) : 0;
  const tot  = sub + vImp;

  // ── Agregar línea ─────────────────────────────────────────────
  const handleAgregar = () => {
    setErrorLinea("");
    if (!articulo)               return setErrorLinea("Selecciona un artículo");
    if (!cantidad || cant <= 0)  return setErrorLinea("La cantidad debe ser mayor a 0");
    if (valorUnitario === "")    return setErrorLinea("Ingresa el valor unitario");

    onAgregar({
      id_articulo:    articulo.id,
      codigo:         articulo.codigo,
      nombre:         articulo.nombre,
      unidad_medida:  articulo.unidad_medida || "",
      marca,
      lote,
      cantidad:       cant,
      valor_unitario: val,
      id_impuesto:    idImpuesto,
      observacion:    obsLinea,
      _subtotal:      sub,
      _valor_imp:     vImp,
      _total:         tot,
    });

    handleLimpiar();
  };

  return (
    <div className="space-y-4">

      {/* ── Búsqueda o chip del artículo seleccionado ── */}
      <div className="space-y-2">
        <label className={labelCls}>Artículo *</label>

        {/* Chip artículo seleccionado */}
        <AnimatePresence>
          {articulo && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border-2 border-blue-200 dark:border-blue-800"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                  <CheckCircleSolid className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide leading-none mb-0.5">
                    Artículo seleccionado
                  </p>
                  <p className="text-sm font-bold text-blue-900 dark:text-blue-100 truncate">
                    {articulo.nombre}
                  </p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs text-blue-600 dark:text-blue-400 font-medium font-mono">
                      {articulo.codigo}
                    </span>
                    <span className="text-xs text-blue-500 dark:text-blue-400">
                      {articulo.unidad_medida}
                    </span>
                    {existencia && (
                      <>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          Stock: <strong className="text-gray-700 dark:text-gray-200">
                            {existencia.stock_actual} {existencia.unidad_medida}
                          </strong>
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          Costo prom.: <strong className="text-gray-700 dark:text-gray-200">
                            {formatCOP(existencia.costo_promedio)}
                          </strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLimpiar}
                className="flex-shrink-0 p-1.5 rounded-md text-blue-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                title="Cambiar artículo"
              >
                <XMarkIcon className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input de búsqueda — oculto si hay artículo seleccionado */}
        {!articulo && (
          <div className="flex gap-2">
            <input
              type="text"
              value={termino}
              onChange={e => setTermino(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleBuscar(); } }}
              placeholder="Nombre o código del artículo..."
              disabled={disabled}
              className={inputCls}
            />
            <button
              type="button"
              onClick={handleBuscar}
              disabled={disabled || buscando || termino.trim().length < 2}
              className={[
                "flex-shrink-0 flex items-center gap-2 px-4 h-9 rounded-lg text-sm font-semibold transition-all duration-200",
                disabled || buscando || termino.trim().length < 2
                  ? "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed border-2 border-gray-200 dark:border-gray-700"
                  : "bg-blue-600 hover:bg-blue-700 text-white border-2 border-transparent shadow-sm",
              ].join(" ")}
            >
              {buscando
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <MagnifyingGlassIcon className="w-4 h-4" />
              }
              <span className="hidden sm:inline">
                {buscando ? "Buscando..." : "Buscar"}
              </span>
            </button>
          </div>
        )}

        {/* Tabla de resultados */}
        <AnimatePresence>
          {!articulo && hasBuscado && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="border-2 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
            >
              {/* Header */}
              <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                  {buscando
                    ? "Buscando..."
                    : resultados.length === 0
                      ? "Sin resultados"
                      : `${resultados.length} resultado${resultados.length !== 1 ? "s" : ""} encontrado${resultados.length !== 1 ? "s" : ""}`
                  }
                </p>
                <button
                  type="button"
                  onClick={() => { setResultados([]); setHasBuscado(false); }}
                  className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors flex items-center gap-1"
                >
                  <XMarkIcon className="w-3.5 h-3.5" />
                  Cerrar
                </button>
              </div>

              {/* DataTable */}
              <div className="bg-white dark:bg-gray-900 max-h-72 overflow-y-auto">
                <DataTable
                  columns={columnsResultados}
                  data={resultados}
                  isLoading={buscando}
                  emptyMessage="No se encontraron artículos con ese criterio"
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

        {/* Aviso si no hay bodega seleccionada */}
        {disabled && (
          <p className="text-xs text-amber-500 dark:text-amber-400 flex items-center gap-1">
            <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
            Selecciona una bodega primero para buscar artículos
          </p>
        )}
      </div>

      {/* ── Campos del detalle — solo en modo normal (no traslado) ── */}
      {!modoTraslado && (
      <AnimatePresence>
        {articulo && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 overflow-hidden"
          >
            {/* Fila: cantidad, valor, marca, lote */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className={labelCls}>
                  Cantidad * <span className="text-gray-400 dark:text-gray-500">({articulo.unidad_medida})</span>
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.001"
                  value={cantidad}
                  onChange={e => { setCantidad(parseFloat(e.target.value) || ""); setErrorLinea(""); }}
                  placeholder="0"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1">
                <label className={labelCls}>Valor Unitario *</label>
                <input
                  type="number"
                  min={0}
                  value={valorUnitario}
                  onChange={e => { setValorUnitario(parseFloat(e.target.value) || ""); setErrorLinea(""); }}
                  placeholder="0"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1">
                <label className={labelCls}>Marca</label>
                <input
                  type="text"
                  value={marca}
                  onChange={e => setMarca(e.target.value)}
                  placeholder="Opcional"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1">
                <label className={labelCls}>Lote</label>
                <input
                  type="text"
                  value={lote}
                  onChange={e => setLote(e.target.value)}
                  placeholder="Opcional"
                  className={inputCls}
                />
              </div>
            </div>

            {/* Fila: impuesto + totales calculados + botón agregar */}
            <div className="flex gap-3 items-end">
              {/* Impuesto */}
              <div className="w-52 flex-shrink-0 space-y-1">
                <label className={labelCls}>Impuesto</label>
                <select
                  value={idImpuesto || ""}
                  onChange={e => setIdImpuesto(e.target.value ? Number(e.target.value) : undefined)}
                  className={inputCls}
                >
                  <option value="">Sin impuesto</option>
                  {impuestos.map(i => (
                    <option key={i.id} value={i.id}>{i.nombre} ({i.porcentaje}%)</option>
                  ))}
                </select>
              </div>

              {/* Totales calculados (solo lectura) */}
              <div className="flex gap-3 flex-1">
                {[
                  { label: "Subtotal",    value: sub, cls: "text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700" },
                  { label: "IVA",         value: vImp, cls: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/40" },
                  { label: "Total línea", value: tot,  cls: "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800/40 font-semibold" },
                ].map(({ label, value, cls }) => (
                  <div key={label} className="flex-1 space-y-1">
                    <label className={labelCls}>{label}</label>
                    <div className={`h-9 px-3 flex items-center text-sm rounded-lg border ${cls}`}>
                      {formatCOP(value)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Botón agregar */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleAgregar}
                className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm flex-shrink-0"
              >
                <PlusIcon className="w-4 h-4" />
                Agregar
              </motion.button>
            </div>

            {/* Observación de línea */}
            <input
              type="text"
              value={obsLinea}
              onChange={e => setObsLinea(e.target.value)}
              placeholder="Observación del artículo (opcional)"
              className={[inputCls, "text-xs h-8"].join(" ")}
            />

            {/* Error de validación */}
            <AnimatePresence>
              {errorLinea && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1"
                >
                  <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
                  {errorLinea}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
      )} {/* fin !modoTraslado */}
    </div>
  );
};

export default ArticuloSearchPanel;