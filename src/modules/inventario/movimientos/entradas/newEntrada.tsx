import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  XMarkIcon,
  ArrowLeftIcon,
} from "@heroicons/react/24/outline";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import Card from "../../../../shared/components/ui/Card";
import PageHeader from "../../../../shared/components/common/pageHeader";
import DataTable from "../../../../shared/components/common/dataTable";
import { ArticuloSearchPanel, ArticuloLineaDetalle } from "../../search/searchArticulo";
import { BodegasRecentsApi } from "../../bodegas/api";
import { searchGeneralApi } from "../../../core/search/search.api";
import {
  ComprobantesEntradaApi,
  GetEntradaByIDApi,
  ImpuestosApi,
  RegisterEntradaApi,
} from "./api";
import {
  EntradaFullResponse,
  RefComprobante,
  RefImpuesto,
} from "./type";

// ─── Clases reutilizables ─────────────────────────────────────
const inputCls = [
  "w-full h-9 px-3 text-sm rounded-lg transition-colors",
  "border border-gray-300 dark:border-gray-700",
  "bg-gray-50 dark:bg-gray-800",
  "text-gray-800 dark:text-gray-200",
  "placeholder-gray-400 dark:placeholder-gray-600",
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400",
].join(" ");

const labelCls = "text-xs font-medium text-gray-600 dark:text-gray-400";

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(v);

const NewEntradaPage: React.FC = () => {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();
  const isViewMode = !!id;

  // ── Cabecera ──────────────────────────────────────────────────
  const [idComprobante,     setIdComprobante]     = useState<number>(0);
  const [idBodega,          setIdBodega]          = useState<number>(0);
  const [idTercero,         setIdTercero]         = useState<number | undefined>();
  const [terceroNombre,     setTerceroNombre]     = useState("");
  const [referenciaExterna, setReferenciaExterna] = useState("");
  const [observaciones,     setObservaciones]     = useState("");
  const [fechaMovimiento,   setFechaMovimiento]   = useState(
    new Date().toISOString().split("T")[0],
  );

  // ── Líneas confirmadas ────────────────────────────────────────
  const [lineas, setLineas] = useState<ArticuloLineaDetalle[]>([]);

  // ── Búsqueda proveedor ────────────────────────────────────────
  const [busquedaTercero,    setBusquedaTercero]    = useState("");
  const [resultadosTercero,  setResultadosTercero]  = useState<any[]>([]);
  const [buscandoTercero,    setBuscandoTercero]    = useState(false);
  const [hasBuscadoTercero,  setHasBuscadoTercero]  = useState(false);

  // ── Refs ──────────────────────────────────────────────────────
  const [comprobantes, setComprobantes] = useState<RefComprobante[]>([]);
  const [bodegas,      setBodegas]      = useState<any[]>([]);
  const [impuestos,    setImpuestos]    = useState<RefImpuesto[]>([]);

  // ── UI ────────────────────────────────────────────────────────
  const [guardando,      setGuardando]      = useState(false);
  const [errorMsg,       setErrorMsg]       = useState("");
  const [entradaDetalle, setEntradaDetalle] = useState<EntradaFullResponse | null>(null);

  // ── Carga inicial ─────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      try {
        const [resComp, resBod, resImp] = await Promise.all([
          ComprobantesEntradaApi(),
          BodegasRecentsApi(),
          ImpuestosApi(),
        ]);
        if (Array.isArray(resComp?.data)) setComprobantes(resComp.data);
        if (Array.isArray(resBod?.data))  setBodegas(resBod.data);
        if (Array.isArray(resImp?.data))  setImpuestos(resImp.data);
        if (id) {
          const entrada = await GetEntradaByIDApi(parseInt(id));
          setEntradaDetalle(entrada);
        }
      } catch {
        showToast("error", "Error", "No se pudieron cargar los datos iniciales");
      }
    };
    init();
  }, [id]);

  // ── Normaliza la respuesta de searchGeneralApi ────────────────
  // searchGeneralApi retorna res.data directamente → { data: [...] }
  const normalizeResults = (raw: any): any[] => {
    if (!raw) return [];
    // Estructura principal: { data: [...] }
    if (Array.isArray(raw.data)) return raw.data;
    // Ya es un array directo
    if (Array.isArray(raw)) return raw;
    // Otras claves posibles como fallback
    for (const key of ["results", "items", "records", "list"]) {
      if (Array.isArray(raw[key])) return raw[key];
    }
    return [];
  };

  // ── Buscar proveedor ──────────────────────────────────────────
  const handleBuscarTercero = async () => {
    const term = busquedaTercero.trim();
    if (term.length < 2) return;
    setBuscandoTercero(true);
    setResultadosTercero([]);
    try {
      // Mismo payload que handleSearchTercero en newUser.tsx
      const res = await searchGeneralApi({
        filters:       {},
        nombre_codigo: term,
        operacion:     5,
      });
      const lista = normalizeResults(res);
      setResultadosTercero(lista);
      setHasBuscadoTercero(true);
    } catch {
      setResultadosTercero([]);
    } finally {
      setBuscandoTercero(false);
    }
  };

  const handleSeleccionarTercero = (t: any) => {
    console.log("tercero seleccionado:", t);
    setIdTercero(t.id);
    setTerceroNombre(t.nombre || t.razon_social || `${t.nombres || ""} ${t.apellidos || ""}`.trim());
    setResultadosTercero([]);
    setBusquedaTercero("");
    setHasBuscadoTercero(false);
  };

  // ── Totales generales ─────────────────────────────────────────
  const totales = lineas.reduce(
    (acc, l) => ({ subtotal: acc.subtotal + l._subtotal, impuesto: acc.impuesto + l._valor_imp, total: acc.total + l._total }),
    { subtotal: 0, impuesto: 0, total: 0 },
  );

  // ── Guardar ───────────────────────────────────────────────────
  const handleGuardar = async () => {
    setErrorMsg("");
    if (!idComprobante)      return setErrorMsg("Selecciona un comprobante");
    if (!idBodega)           return setErrorMsg("Selecciona una bodega");
    if (!fechaMovimiento)    return setErrorMsg("Selecciona una fecha");
    if (lineas.length === 0) return setErrorMsg("Agrega al menos un artículo");
    setGuardando(true);
    try {
      const res = await RegisterEntradaApi({
        id_comprobante: idComprobante, id_bodega: idBodega,
        id_tercero: idTercero, referencia_externa: referenciaExterna,
        observaciones, fecha_movimiento: fechaMovimiento,
        detalle: lineas.map(l => ({
          id_articulo:    l.id_articulo,
          id_proveedor:   idTercero,
          marca:          l.marca,
          lote:           l.lote,
          cantidad:       l.cantidad,
          valor_unitario: l.valor_unitario,
          id_impuesto:    l.id_impuesto,
          observacion:    l.observacion,
        })),
      });
      sessionStorage.setItem("formSuccess", `Entrada ${res.prefijo}-${res.consecutivo} registrada exitosamente`);
      navigate("/inventario/search-entradas");
    } catch (error: any) {
      const msg = error.response?.data?.error || error.response?.data?.detalle || "Error al registrar la entrada";
      setErrorMsg(msg);
      showToast("error", "¡Error!", msg);
    } finally { setGuardando(false); }
  };

  // ── Modo vista ────────────────────────────────────────────────
  if (isViewMode && entradaDetalle) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <PageHeader
          title={`Entrada ${entradaDetalle.prefijo}-${entradaDetalle.consecutivo}`}
          subtitle={`${entradaDetalle.comprobante} — ${entradaDetalle.fecha_movimiento}`}
          action={{ label: "Nueva Entrada", icon: PlusIcon, onClick: () => navigate("/inventario/new-entrada"), variant: "primary" }}
        />
        <Card className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {[["Bodega", entradaDetalle.bodega], ["Proveedor", entradaDetalle.proveedor || "—"], ["Doc. Soporte", entradaDetalle.referencia_externa || "—"], ["Estado", entradaDetalle.estado]].map(([label, value]) => (
              <div key={label}>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
                <p className="font-semibold text-gray-800 dark:text-gray-200">{value}</p>
              </div>
            ))}
          </div>
          {entradaDetalle.observaciones && <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{entradaDetalle.observaciones}</p>}
        </Card>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/80">
                  {["Código","Artículo","Unidad","Marca","Lote","Cantidad","Valor Unit.","IVA","Total"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {entradaDetalle.detalle.map((d, i) => (
                  <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500 dark:text-gray-400">{d.codigo}</td>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{d.nombre}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{d.unidad_medida}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{d.marca || "—"}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{d.lote || "—"}</td>
                    <td className="px-4 py-3 font-semibold text-gray-800 dark:text-gray-200">{d.cantidad}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{formatCOP(d.valor_unitario)}</td>
                    <td className="px-4 py-3 text-amber-500 dark:text-amber-400">{formatCOP(d.valor_impuesto)}</td>
                    <td className="px-4 py-3 font-semibold text-green-600 dark:text-green-400">{formatCOP(d.valor_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-8 px-6 py-4 border-t border-gray-100 dark:border-gray-800">
            <div className="text-right"><p className="text-xs text-gray-500">Subtotal</p><p className="font-semibold text-gray-800 dark:text-gray-200">{formatCOP(entradaDetalle.valor_subtotal)}</p></div>
            <div className="text-right"><p className="text-xs text-gray-500">Impuestos</p><p className="font-semibold text-amber-500 dark:text-amber-400">{formatCOP(entradaDetalle.valor_impuesto)}</p></div>
            <div className="text-right"><p className="text-xs text-gray-500">Total</p><p className="text-lg font-bold text-green-600 dark:text-green-400">{formatCOP(entradaDetalle.valor_total)}</p></div>
          </div>
        </Card>
      </motion.div>
    );
  }

  // ── Modo creación ─────────────────────────────────────────────
  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title} message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
        <div className="flex items-start justify-between">
          <PageHeader
            title="Nueva Entrada de Mercancía"
            subtitle="Registra el ingreso de productos al inventario"
          />
          <button
            onClick={() => navigate("/inventario/search-entradas")}
            className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors shadow-sm flex-shrink-0 mt-1"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            Cancelar
          </button>
        </div>

        {/* ── Cabecera ── */}
        <Card className="p-5 space-y-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800">
            Cabecera del documento
          </p>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className={labelCls}>Comprobante *</label>
              <select value={idComprobante} onChange={e => setIdComprobante(Number(e.target.value))} className={inputCls}>
                <option value={0}>Seleccionar...</option>
                {comprobantes.map(c => <option key={c.id} value={c.id}>{c.nombre} ({c.prefijo})</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Bodega *</label>
              <select value={idBodega} onChange={e => setIdBodega(Number(e.target.value))} className={inputCls}>
                <option value={0}>Seleccionar...</option>
                {bodegas.map((b: any) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Fecha *</label>
              <input type="date" value={fechaMovimiento} onChange={e => setFechaMovimiento(e.target.value)} className={inputCls} />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>N° Factura / Remisión</label>
              <input type="text" value={referenciaExterna} onChange={e => setReferenciaExterna(e.target.value)} placeholder="FAC-001234" className={inputCls} />
            </div>
          </div>

          {/* Proveedor */}
          <div className="space-y-2">
            <label className={labelCls}>Proveedor</label>

            {/* Tercero seleccionado — igual al chip de TerceroSearchRenderer */}
            <AnimatePresence>
              {idTercero && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border-2 border-blue-200 dark:border-blue-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                      <CheckCircleIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide leading-none mb-0.5">
                        Proveedor seleccionado
                      </p>
                      <p className="text-sm font-bold text-blue-900 dark:text-blue-100 truncate">
                        {terceroNombre}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setIdTercero(undefined); setTerceroNombre(""); setResultadosTercero([]); setBusquedaTercero(""); }}
                    className="flex-shrink-0 p-1.5 rounded-md text-blue-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Campo de búsqueda — solo visible si no hay selección */}
            {!idTercero && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={busquedaTercero}
                  onChange={e => setBusquedaTercero(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleBuscarTercero(); } }}
                  placeholder="Documento o nombre del proveedor..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={handleBuscarTercero}
                  disabled={buscandoTercero || busquedaTercero.trim().length < 2}
                  className={[
                    "flex-shrink-0 flex items-center gap-2 px-4 h-9 rounded-lg text-sm font-semibold transition-all duration-200",
                    buscandoTercero || busquedaTercero.trim().length < 2
                      ? "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed border-2 border-gray-200 dark:border-gray-700"
                      : "bg-blue-600 hover:bg-blue-700 text-white border-2 border-transparent shadow-sm",
                  ].join(" ")}
                >
                  {buscandoTercero
                    ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <MagnifyingGlassIcon className="w-4 h-4" />
                  }
                  <span className="hidden sm:inline">
                    {buscandoTercero ? "Buscando..." : "Buscar"}
                  </span>
                </button>
              </div>
            )}

            {/* Tabla de resultados — igual a TerceroSearchRenderer */}
            <AnimatePresence>
              {!idTercero && hasBuscadoTercero && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="border-2 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                      {buscandoTercero ? "Buscando..."
                        : resultadosTercero.length === 0 ? "Sin resultados"
                        : `${resultadosTercero.length} resultado${resultadosTercero.length !== 1 ? "s" : ""} encontrado${resultadosTercero.length !== 1 ? "s" : ""}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => { setResultadosTercero([]); setBusquedaTercero(""); setHasBuscadoTercero(false); }}
                      className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors flex items-center gap-1"
                    >
                      <XMarkIcon className="w-3.5 h-3.5" />
                      Cerrar
                    </button>
                  </div>
                  <div className="bg-white dark:bg-gray-900 max-h-72 overflow-y-auto">
                    <DataTable
                      columns={[
                        { key: "numero_documento", label: "Documento" },
                        { key: "nombre",           label: "Nombre"   },
                      ]}
                      data={resultadosTercero}
                      isLoading={buscandoTercero}
                      emptyMessage="No se encontraron proveedores con ese criterio"
                      showPagination={resultadosTercero.length > 5}
                      itemsPerPage={5}
                      pageSizeOptions={[5, 10]}
                      actions={[
                        {
                          label: "Seleccionar",
                          variant: "primary",
                          icon: CheckCircleIcon,
                          onClick: (row: any) => handleSeleccionarTercero(row),
                        },
                      ]}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Observaciones */}
          <div className="space-y-1">
            <label className={labelCls}>Observaciones</label>
            <textarea rows={2} value={observaciones} onChange={e => setObservaciones(e.target.value)}
              placeholder="Observaciones generales del documento..."
              className={[inputCls, "h-auto py-2 resize-none"].join(" ")} />
          </div>
        </Card>

        {/* ── Panel de captura ── */}
        <Card className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800 mb-4">
            Agregar artículo
          </p>
          <ArticuloSearchPanel
            idBodega={idBodega}
            impuestos={impuestos}
            disabled={!idBodega}
            onAgregar={linea => setLineas(prev => [...prev, linea])}
          />
        </Card>

        {/* ── Tabla de artículos agregados ── */}
        <Card className="overflow-hidden bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Artículos agregados
              {lineas.length > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-full text-xs font-medium">
                  {lineas.length}
                </span>
              )}
            </p>
          </div>

          {lineas.length === 0 ? (
            <div className="py-12 flex flex-col items-center gap-2 text-gray-300 dark:text-gray-600">
              <PlusIcon className="w-8 h-8" />
              <p className="text-sm">Aún no has agregado artículos</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800/80">
                      {["Artículo","Unidad","Marca","Lote","Cantidad","Valor Unit.","Subtotal","IVA","Total",""].map(h => (
                        <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <AnimatePresence>
                      {lineas.map((l, i) => (
                        <motion.tr key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                          <td className="px-4 py-2.5 font-medium text-gray-800 dark:text-gray-200">{l.nombre}</td>
                          <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">{l.unidad_medida}</td>
                          <td className="px-4 py-2.5 text-gray-500 dark:text-gray-400">{l.marca || "—"}</td>
                          <td className="px-4 py-2.5 text-gray-500 dark:text-gray-400">{l.lote || "—"}</td>
                          <td className="px-4 py-2.5 font-semibold text-gray-800 dark:text-gray-200">{l.cantidad}</td>
                          <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">{formatCOP(l.valor_unitario)}</td>
                          <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">{formatCOP(l._subtotal)}</td>
                          <td className="px-4 py-2.5 text-amber-500 dark:text-amber-400">{formatCOP(l._valor_imp)}</td>
                          <td className="px-4 py-2.5 font-semibold text-green-600 dark:text-green-400">{formatCOP(l._total)}</td>
                          <td className="px-4 py-2.5">
                            <button onClick={() => setLineas(prev => prev.filter((_, idx) => idx !== i))}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                              <TrashIcon className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              {/* Totales + acciones */}
              <div className="flex items-center justify-between px-5 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
                <div className="flex gap-8 text-sm">
                  <div><p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Subtotal</p><p className="font-semibold text-gray-800 dark:text-gray-200">{formatCOP(totales.subtotal)}</p></div>
                  <div><p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Impuestos</p><p className="font-semibold text-amber-500 dark:text-amber-400">{formatCOP(totales.impuesto)}</p></div>
                  <div><p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Total</p><p className="text-lg font-bold text-green-600 dark:text-green-400">{formatCOP(totales.total)}</p></div>
                </div>

                <div className="flex items-center gap-3">
                  <AnimatePresence>
                    {errorMsg && (
                      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1">
                        <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" />
                        {errorMsg}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <button onClick={() => navigate("/inventario/search-entradas")}
                    className="h-9 px-4 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    Cancelar
                  </button>

                  <motion.button whileTap={{ scale: 0.97 }} onClick={handleGuardar} disabled={guardando}
                    className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm">
                    {guardando
                      ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : <CheckCircleIcon className="w-4 h-4" />}
                    {guardando ? "Guardando..." : "Registrar Entrada"}
                  </motion.button>
                </div>
              </div>
            </>
          )}
        </Card>
      </motion.div>
    </>
  );
};

export default NewEntradaPage;