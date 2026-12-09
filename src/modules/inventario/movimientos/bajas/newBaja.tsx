import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon, TrashIcon, ArrowLeftIcon, CheckCircleIcon,
  ExclamationCircleIcon, ExclamationTriangleIcon, XMarkIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import Card        from "../../../../shared/components/ui/Card";
import PageHeader  from "../../../../shared/components/common/pageHeader";
import { ArticuloSearchPanel, ArticuloLineaDetalle } from "../../search/searchArticulo";
import {
  RegisterBajaApi, GetBajaByIDApi,
  SubtiposBajaApi, ComprobantesBasjaApi, BodegasApi, LotesArticuloBodegaBajaApi,
} from "./api";
import {
  RefSubtipoMovimiento, RefComprobanteBaja, RefLoteBaja, BajaFullResponse,
} from "./type";

const inputCls = [
  "w-full h-9 px-3 text-sm rounded-lg transition-colors",
  "border border-gray-300 dark:border-gray-700",
  "bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200",
  "placeholder-gray-400 dark:placeholder-gray-600",
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400",
  "disabled:opacity-40 disabled:cursor-not-allowed",
].join(" ");

const labelCls = "text-xs font-medium text-gray-600 dark:text-gray-400";

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 }).format(v);

interface LineaBaja {
  id_articulo:   number;
  nombre:        string;
  unidad_medida: string;
  lote:          string;
  cantidad:      number;
  stock_origen:  number;
  id_subtipo_movimiento:  number;
  subtipo_nombre: string;
  observacion:   string;
}

const NewBajaPage: React.FC = () => {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();
  const isViewMode = !!id;

  // Cabecera
  const [idComprobante,       setIdComprobante]       = useState<number>(0);
  const [idBodega,            setIdBodega]            = useState<number>(0);
  const [idSubtipoDocumento,  setIdSubtipoDocumento]  = useState<number>(0); // subtipo del documento
  const [fechaMovimiento,     setFechaMovimiento]     = useState(new Date().toISOString().split("T")[0]);
  const [referenciaExterna,   setReferenciaExterna]   = useState("");
  const [observaciones,       setObservaciones]       = useState("");

  // Panel artículo
  const [articulo,         setArticulo]         = useState<ArticuloLineaDetalle | null>(null);
  const [lotes,            setLotes]            = useState<RefLoteBaja[]>([]);
  const [loteSeleccionado, setLoteSeleccionado] = useState<string>("");
  const [stockLote,        setStockLote]        = useState<number>(0);
  const [cargandoLotes,    setCargandoLotes]    = useState(false);
  const [cantidad,         setCantidad]         = useState<number | "">("");
  const [obsLinea,         setObsLinea]         = useState("");
  const [errorLinea,       setErrorLinea]       = useState("");

  // Líneas
  const [lineas, setLineas] = useState<LineaBaja[]>([]);

  // Refs
  const [comprobantes, setComprobantes] = useState<RefComprobanteBaja[]>([]);
  const [bodegas,      setBodegas]      = useState<any[]>([]);
  const [subtipos,    setTiposBaja]    = useState<RefSubtipoMovimiento[]>([]);

  // UI
  const [guardando,    setGuardando]    = useState(false);
  const [errorMsg,     setErrorMsg]     = useState("");
  const [bajaDetalle,  setBajaDetalle]  = useState<BajaFullResponse | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const [resComp, resBod, resTipos] = await Promise.all([
          ComprobantesBasjaApi(), BodegasApi(), SubtiposBajaApi(),
        ]);
        if (Array.isArray(resComp?.data)) setComprobantes(resComp.data);
        if (Array.isArray(resBod?.data))  setBodegas(resBod.data);
        if (Array.isArray(resTipos?.data)) setTiposBaja(resTipos.data);
        if (id) {
          const data = await GetBajaByIDApi(parseInt(id));
          setBajaDetalle(data);
        }
      } catch { showToast("error", "Error", "No se pudieron cargar los datos"); }
    };
    init();
  }, [id]);

  // Cargar lotes al seleccionar artículo
  useEffect(() => {
    if (!articulo || !idBodega) {
      setLotes([]); setLoteSeleccionado(""); setStockLote(0); return;
    }
    const cargar = async () => {
      setCargandoLotes(true);
      try {
        const data: RefLoteBaja[] = await LotesArticuloBodegaBajaApi(articulo.id_articulo, idBodega);
        setLotes(data);
        if (data.length === 1) { setLoteSeleccionado(data[0].lote); setStockLote(data[0].stock_actual); }
        else { setLoteSeleccionado(""); setStockLote(0); }
      } catch { setLotes([]); }
      finally { setCargandoLotes(false); }
    };
    cargar();
  }, [articulo, idBodega]);

  const handleCambioLote = (lote: string) => {
    setLoteSeleccionado(lote);
    setStockLote(lotes.find(l => l.lote === lote)?.stock_actual ?? 0);
    setCantidad(""); setErrorLinea("");
  };

  const handleArticuloSeleccionado = (linea: ArticuloLineaDetalle) => {
    setArticulo(linea);
    setLotes([]); setLoteSeleccionado(""); setStockLote(0);
    setCantidad(""); setObsLinea(""); setErrorLinea("");
  };

  const handleLimpiarArticulo = () => {
    setArticulo(null);
    setLotes([]); setLoteSeleccionado(""); setStockLote(0);
    setCantidad(""); setObsLinea(""); setErrorLinea("");
  };

  const handleAgregarLinea = () => {
    setErrorLinea("");
    if (!articulo)                             return setErrorLinea("Selecciona un artículo");
    if (!idBodega)                             return setErrorLinea("Selecciona la bodega");
    if (lotes.length === 0)                    return setErrorLinea("Sin existencias en la bodega");
    if (!loteSeleccionado && lotes.length > 1) return setErrorLinea("Selecciona el lote");
    if (!cantidad || Number(cantidad) <= 0)    return setErrorLinea("La cantidad debe ser mayor a 0");
    if (Number(cantidad) > stockLote)
      return setErrorLinea(`Stock insuficiente. Disponible: ${stockLote} ${articulo.unidad_medida}`);

    // El subtipo es del documento (cabecera), no por línea
    const subtipo_nombre = subtipos.find(s => s.id === idSubtipoDocumento)?.nombre || "";
    setLineas(prev => [...prev, {
      id_articulo:           articulo.id_articulo,
      nombre:                articulo.nombre,
      unidad_medida:         articulo.unidad_medida,
      lote:                  loteSeleccionado,
      cantidad:              Number(cantidad),
      stock_origen:          stockLote,
      id_subtipo_movimiento: 0,       // 0 = hereda del encabezado
      subtipo_nombre,
      observacion:           obsLinea,
    }]);
    handleLimpiarArticulo();
  };

  const handleGuardar = async () => {
    setErrorMsg("");
    if (!idComprobante)         return setErrorMsg("Selecciona un comprobante");
    if (!idBodega)              return setErrorMsg("Selecciona la bodega");
    if (!idSubtipoDocumento)    return setErrorMsg("Selecciona el tipo de baja");
    if (lineas.length === 0)    return setErrorMsg("Agrega al menos un artículo");

    setGuardando(true);
    try {
      const res = await RegisterBajaApi({
        id_comprobante:        idComprobante,
        id_bodega:             idBodega,
        id_subtipo_movimiento: idSubtipoDocumento,  // ← subtipo del documento (obligatorio)
        referencia_externa:    referenciaExterna,
        observaciones,
        fecha_movimiento:      fechaMovimiento,
        detalle: lineas.map(l => ({
          id_articulo:           l.id_articulo,
          lote:                  l.lote,
          cantidad:              l.cantidad,
          id_subtipo_movimiento: l.id_subtipo_movimiento || 0, // 0 = hereda del encabezado
          observacion:           l.observacion,
        })),
      });
      sessionStorage.setItem("formSuccess", `Baja ${res.prefijo}-${res.consecutivo} registrada exitosamente`);
      navigate("/inventario/search-bajas");
    } catch (error: any) {
      const msg = error.response?.data?.error || "Error al registrar la baja";
      setErrorMsg(msg); showToast("error", "¡Error!", msg);
    } finally { setGuardando(false); }
  };

  // Modo vista
  if (isViewMode && bajaDetalle) {
    const estadoColor = bajaDetalle.estado.toLowerCase() === "ejecutado"
      ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
      : bajaDetalle.estado.toLowerCase() === "anulado"
      ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
      : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400";

    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <PageHeader title={`Baja ${bajaDetalle.prefijo}-${bajaDetalle.consecutivo}`} subtitle={`${bajaDetalle.comprobante} — ${bajaDetalle.fecha_movimiento}`} />
        <Card className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {[["Bodega", bajaDetalle.bodega], ["Doc. Soporte", bajaDetalle.referencia_externa || "—"], ["Estado", ""], ["Total Costo", formatCOP(bajaDetalle.total_costo)]].map(([label, value], i) => (
              <div key={i}>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
                {label === "Estado"
                  ? <span className={`px-2 py-1 rounded-full text-xs font-medium ${estadoColor}`}>{bajaDetalle.estado}</span>
                  : <p className="font-semibold text-gray-800 dark:text-gray-200">{value as string}</p>
                }
              </div>
            ))}
          </div>
        </Card>
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-800/80">
                {["Artículo","Unidad","Lote","Tipo Baja","Cantidad","Costo Unit.","Costo Total","Observación"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {bajaDetalle.detalle.map((d, i) => (
                <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{d.nombre}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{d.unidad_medida}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono">{d.lote || "Sin lote"}</span></td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded text-xs">{d.tipo_baja}</span></td>
                  <td className="px-4 py-3 font-semibold text-red-600 dark:text-red-400">{d.cantidad}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{formatCOP(d.costo_unitario)}</td>
                  <td className="px-4 py-3 font-semibold text-gray-800 dark:text-gray-200">{formatCOP(d.costo_total)}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{d.observacion || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </motion.div>
    );
  }

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title} message={toast.message} onClose={hideToast} position="top-right" duration={5000} />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">

        <div className="flex items-start justify-between">
          <PageHeader title="Nueva Baja de Inventario" subtitle="Registra la salida de artículos del inventario" />
          <button onClick={() => navigate("/inventario/search-bajas")}
            className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors shadow-sm flex-shrink-0 mt-1">
            <ArrowLeftIcon className="w-3.5 h-3.5" /> Cancelar
          </button>
        </div>

        {/* ── Bloque 1: Cabecera ── */}
        <Card className="p-5 space-y-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800">
            Cabecera del documento
          </p>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="space-y-1">
              <label className={labelCls}>Comprobante *</label>
              <select value={idComprobante} onChange={e => setIdComprobante(Number(e.target.value))} className={inputCls}>
                <option value={0}>Seleccionar...</option>
                {comprobantes.map(c => <option key={c.id} value={c.id}>{c.nombre} ({c.prefijo})</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Bodega *</label>
              <select value={idBodega} onChange={e => { setIdBodega(Number(e.target.value)); handleLimpiarArticulo(); }} className={inputCls}>
                <option value={0}>Seleccionar...</option>
                {bodegas.map((b: any) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Tipo de baja *</label>
              <select value={idSubtipoDocumento} onChange={e => setIdSubtipoDocumento(Number(e.target.value))} className={inputCls}>
                <option value={0}>Seleccionar...</option>
                {subtipos.map(s => <option key={s.id} value={s.id}>{s.nombre}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Fecha *</label>
              <input type="date" value={fechaMovimiento} onChange={e => setFechaMovimiento(e.target.value)} className={inputCls} />
            </div>
            <div className="space-y-1">
              <label className={labelCls}>Doc. Soporte</label>
              <input type="text" value={referenciaExterna} onChange={e => setReferenciaExterna(e.target.value)} placeholder="Opcional" className={inputCls} />
            </div>
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Observaciones</label>
            <input type="text" value={observaciones} onChange={e => setObservaciones(e.target.value)} placeholder="Observaciones del documento (opcional)" className={inputCls} />
          </div>
        </Card>

        {/* ── Bloque 2: Artículo ── */}
        <Card className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800 mb-4">
            Agregar artículo a la baja
          </p>

          {!idBodega && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 mb-4">
              <ExclamationTriangleIcon className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <p className="text-xs text-amber-600 dark:text-amber-400">Selecciona la bodega para buscar artículos</p>
            </div>
          )}

          <ArticuloSearchPanel idBodega={idBodega} impuestos={[]} disabled={!idBodega} modoTraslado onAgregar={handleArticuloSeleccionado} />

          <AnimatePresence>
            {articulo && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 space-y-4">

                  {/* Chip artículo */}
                  <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border-2 border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center flex-shrink-0">
                        <CheckCircleSolid className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide leading-none mb-0.5">Artículo seleccionado</p>
                        <p className="text-sm font-bold text-blue-900 dark:text-blue-100 truncate">{articulo.nombre}</p>
                        <p className="text-xs text-blue-500 dark:text-blue-400 font-mono">{articulo.codigo} · {articulo.unidad_medida}</p>
                      </div>
                    </div>
                    <button type="button" onClick={handleLimpiarArticulo} className="p-1.5 rounded-md text-blue-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Lote · Stock · Tipo baja · Cantidad */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">

                    {/* Lote */}
                    <div className="space-y-1">
                      <label className={labelCls}>
                        Lote *{cargandoLotes && <span className="inline-block w-3 h-3 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin ml-1" />}
                      </label>
                      {!cargandoLotes && lotes.length === 0 ? (
                        <div className="h-9 px-3 flex items-center gap-2 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-xs text-red-500 dark:text-red-400">
                          <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" /> Sin existencias en bodega
                        </div>
                      ) : (
                        <select value={loteSeleccionado} onChange={e => handleCambioLote(e.target.value)} className={inputCls} disabled={cargandoLotes}>
                          <option value="">Seleccionar lote...</option>
                          {lotes.map(l => (
                            <option key={l.lote} value={l.lote}>
                              {l.lote === "" ? "Sin lote" : l.lote} — Stock: {l.stock_actual} {articulo.unidad_medida}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Stock */}
                    <div className="space-y-1">
                      <label className={labelCls}>Existencias en bodega</label>
                      <div className={["h-9 px-3 flex items-center text-sm rounded-lg border font-semibold",
                        stockLote > 0 ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800/40 text-green-700 dark:text-green-400"
                          : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400"].join(" ")}>
                        {loteSeleccionado !== "" ? `${stockLote} ${articulo.unidad_medida}` : "—"}
                      </div>
                    </div>

                    {/* Cantidad */}
                    <div className="space-y-1">
                      <label className={labelCls}>Cantidad * <span className="text-gray-400">({articulo.unidad_medida})</span></label>
                      <input type="number" min={0} step="0.001" value={cantidad}
                        onChange={e => { setCantidad(parseFloat(e.target.value) || ""); setErrorLinea(""); }}
                        placeholder="0" disabled={!loteSeleccionado && lotes.length > 0}
                        className={[inputCls, Number(cantidad) > stockLote && stockLote > 0 ? "border-red-400 focus:ring-red-400/20" : ""].join(" ")} />
                      {loteSeleccionado && stockLote > 0 && Number(cantidad) > 0 && (
                        <div className="h-1 w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all ${Number(cantidad) > stockLote ? "bg-red-500" : "bg-red-400"}`}
                            style={{ width: `${Math.min((Number(cantidad) / stockLote) * 100, 100)}%` }} />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Observación línea */}
                  <input type="text" value={obsLinea} onChange={e => setObsLinea(e.target.value)}
                    placeholder="Observación de la baja (opcional)" className={[inputCls, "h-8 text-xs"].join(" ")} />

                  <AnimatePresence>
                    {errorLinea && (
                      <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1">
                        <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />{errorLinea}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <motion.button whileTap={{ scale: 0.97 }} onClick={handleAgregarLinea}
                    disabled={lotes.length === 0}
                    className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-green-600 hover:bg-green-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm">
                    <PlusIcon className="w-4 h-4" /> Agregar a la baja
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        {/* ── Bloque 3: Tabla ── */}
        <Card className="overflow-hidden bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Artículos a dar de baja
              {lineas.length > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 rounded-full text-xs font-medium">{lineas.length}</span>
              )}
            </p>
          </div>

          {lineas.length === 0 ? (
            <div className="py-12 flex flex-col items-center gap-2 text-gray-300 dark:text-gray-600">
              <TrashIcon className="w-8 h-8" />
              <p className="text-sm">Aún no has agregado artículos</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800/80">
                      {["Artículo","Unidad","Lote","Tipo Baja","Cantidad","Stock","Observación",""].map(h => (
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
                          <td className="px-4 py-2.5">
                            <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono text-gray-600 dark:text-gray-300">
                              {l.lote === "" ? "Sin lote" : l.lote}
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="px-2 py-0.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded text-xs">
                              {l.subtipo_nombre}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-red-600 dark:text-red-400">{l.cantidad}</td>
                          <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">{l.stock_origen}</td>
                          <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">{l.observacion || "—"}</td>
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
              <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
                <AnimatePresence>
                  {errorMsg && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1 mr-auto">
                      <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" />{errorMsg}
                    </motion.p>
                  )}
                </AnimatePresence>
                <motion.button whileTap={{ scale: 0.97 }} onClick={handleGuardar} disabled={guardando}
                  className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm">
                  {guardando
                    ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <CheckCircleIcon className="w-4 h-4" />
                  }
                  {guardando ? "Guardando..." : "Registrar Baja"}
                </motion.button>
              </div>
            </>
          )}
        </Card>

      </motion.div>
    </>
  );
};

export default NewBajaPage;