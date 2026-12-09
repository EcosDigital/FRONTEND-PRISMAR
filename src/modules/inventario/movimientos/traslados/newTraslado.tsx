import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  TrashIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";

import Toast, { useToast }  from "../../../../shared/components/common/toast";
import Card                  from "../../../../shared/components/ui/Card";
import PageHeader            from "../../../../shared/components/common/pageHeader";
import { ArticuloSearchPanel, ArticuloLineaDetalle } from "../../search/searchArticulo";
import {
  BodegasTrasladoApi,
  ComprobantesTrasladorApi,
  LotesArticuloBodegaApi,
  RegisterTrasladoApi,
  GetTrasladoByIDApi,
} from "./api";
import {
  RefBodega,
  RefComprobanteTraslado,
  RefLote,
  TrasladoFullResponse,
} from "./types";

// ─── Estilos base ─────────────────────────────────────────────
const inputCls = [
  "w-full h-9 px-3 text-sm rounded-lg transition-colors",
  "border border-gray-300 dark:border-gray-700",
  "bg-gray-50 dark:bg-gray-800",
  "text-gray-800 dark:text-gray-200",
  "placeholder-gray-400 dark:placeholder-gray-600",
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400",
  "disabled:opacity-40 disabled:cursor-not-allowed",
].join(" ");

const labelCls = "text-xs font-medium text-gray-600 dark:text-gray-400";

// ─── Línea del traslado ───────────────────────────────────────
interface LineaTraslado {
  id_articulo:   number;
  nombre:        string;
  unidad_medida: string;
  lote:          string;
  cantidad:      number;
  stock_origen:  number;
  observacion:   string;
}

const NewTrasladoPage: React.FC = () => {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();
  const isViewMode = !!id;

  // ── Cabecera ──────────────────────────────────────────────────
  const [idComprobante,   setIdComprobante]   = useState<number>(0);
  const [idBodegaOrigen,  setIdBodegaOrigen]  = useState<number>(0);
  const [idBodegaDestino, setIdBodegaDestino] = useState<number>(0);
  const [fechaMovimiento, setFechaMovimiento] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [observaciones, setObservaciones] = useState("");

  // ── Artículo seleccionado ─────────────────────────────────────
  const [articulo,         setArticulo]         = useState<ArticuloLineaDetalle | null>(null);
  const [lotes,            setLotes]            = useState<RefLote[]>([]);
  const [loteSeleccionado, setLoteSeleccionado] = useState<string>("");
  const [stockLote,        setStockLote]        = useState<number>(0);
  const [cargandoLotes,    setCargandoLotes]    = useState(false);
  const [cantidad,         setCantidad]         = useState<number | "">("");
  const [obsLinea,         setObsLinea]         = useState("");
  const [errorLinea,       setErrorLinea]       = useState("");

  // ── Líneas confirmadas ────────────────────────────────────────
  const [lineas, setLineas] = useState<LineaTraslado[]>([]);

  // ── Refs ──────────────────────────────────────────────────────
  const [comprobantes, setComprobantes] = useState<RefComprobanteTraslado[]>([]);
  const [bodegas,      setBodegas]      = useState<RefBodega[]>([]);

  // ── UI ────────────────────────────────────────────────────────
  const [guardando,       setGuardando]       = useState(false);
  const [errorMsg,        setErrorMsg]        = useState("");
  const [trasladoDetalle, setTrasladoDetalle] = useState<TrasladoFullResponse | null>(null);

  // ── Carga inicial ─────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      try {
        const [resComp, resBod] = await Promise.all([
          ComprobantesTrasladorApi(),
          BodegasTrasladoApi(),
        ]);
        if (Array.isArray(resComp?.data)) setComprobantes(resComp.data);
        if (Array.isArray(resBod?.data))  setBodegas(resBod.data);
        if (id) {
          const data = await GetTrasladoByIDApi(parseInt(id));
          setTrasladoDetalle(data);
        }
      } catch {
        showToast("error", "Error", "No se pudieron cargar los datos iniciales");
      }
    };
    init();
  }, [id]);

  // ── Cargar lotes al seleccionar artículo o cambiar bodega ─────
  useEffect(() => {
    if (!articulo || !idBodegaOrigen) {
      setLotes([]); setLoteSeleccionado(""); setStockLote(0);
      return;
    }
    const cargar = async () => {
      setCargandoLotes(true);
      try {
        const data: RefLote[] = await LotesArticuloBodegaApi(
          articulo.id_articulo, idBodegaOrigen,
        );
        setLotes(data);
        // Auto-seleccionar si solo hay un lote disponible
        if (data.length === 1) {
          setLoteSeleccionado(data[0].lote);
          setStockLote(data[0].stock_actual);
        } else {
          setLoteSeleccionado(""); setStockLote(0);
        }
      } catch {
        setLotes([]);
      } finally {
        setCargandoLotes(false);
      }
    };
    cargar();
  }, [articulo, idBodegaOrigen]);

  // ── Cambio de lote ────────────────────────────────────────────
  const handleCambioLote = (lote: string) => {
    setLoteSeleccionado(lote);
    const found = lotes.find(l => l.lote === lote);
    setStockLote(found?.stock_actual ?? 0);
    setCantidad(""); setErrorLinea("");
  };

  // ── Artículo seleccionado desde búsqueda ──────────────────────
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

  // ── Agregar línea ─────────────────────────────────────────────
  const handleAgregarLinea = () => {
    setErrorLinea("");
    if (!articulo)                             return setErrorLinea("Selecciona un artículo");
    if (!idBodegaOrigen)                       return setErrorLinea("Selecciona la bodega origen");
    if (lotes.length === 0)                    return setErrorLinea("Sin existencias en la bodega origen");
    if (!loteSeleccionado && lotes.length > 1) return setErrorLinea("Selecciona el lote a trasladar");
    if (!cantidad || Number(cantidad) <= 0)    return setErrorLinea("La cantidad debe ser mayor a 0");
    if (Number(cantidad) > stockLote)
      return setErrorLinea(`Stock insuficiente. Disponible: ${stockLote} ${articulo.unidad_medida}`);

    setLineas(prev => [...prev, {
      id_articulo:   articulo.id_articulo,
      nombre:        articulo.nombre,
      unidad_medida: articulo.unidad_medida,
      lote:          loteSeleccionado,
      cantidad:      Number(cantidad),
      stock_origen:  stockLote,
      observacion:   obsLinea,
    }]);
    handleLimpiarArticulo();
  };

  // ── Guardar traslado ──────────────────────────────────────────
  const handleGuardar = async () => {
    setErrorMsg("");
    if (!idComprobante)                     return setErrorMsg("Selecciona un comprobante");
    if (!idBodegaOrigen)                    return setErrorMsg("Selecciona la bodega origen");
    if (!idBodegaDestino)                   return setErrorMsg("Selecciona la bodega destino");
    if (idBodegaOrigen === idBodegaDestino)  return setErrorMsg("Origen y destino no pueden ser la misma bodega");
    if (lineas.length === 0)                return setErrorMsg("Agrega al menos un artículo");

    setGuardando(true);
    try {
      const res = await RegisterTrasladoApi({
        id_comprobante:     idComprobante,
        id_bodega_origen:   idBodegaOrigen,
        id_bodega_destino:  idBodegaDestino,
        referencia_externa: "",
        observaciones,
        fecha_movimiento:   fechaMovimiento,
        detalle: lineas.map(l => ({
          id_articulo: l.id_articulo,
          lote:        l.lote,
          cantidad:    l.cantidad,
          observacion: l.observacion,
        })),
      });
      sessionStorage.setItem(
        "formSuccess",
        `Traslado ${res.prefijo}-${res.consecutivo} registrado exitosamente`,
      );
      navigate("/inventario/search-traslados");
    } catch (error: any) {
      const msg = error.response?.data?.error || "Error al registrar el traslado";
      setErrorMsg(msg);
      showToast("error", "¡Error!", msg);
    } finally {
      setGuardando(false);
    }
  };

  // ── Modo vista ────────────────────────────────────────────────
  if (isViewMode && trasladoDetalle) {
    const estadoColor =
      trasladoDetalle.estado.toLowerCase() === "ejecutado"
        ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
        : trasladoDetalle.estado.toLowerCase() === "anulado"
        ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
        : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400";

    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <PageHeader
          title={`Traslado ${trasladoDetalle.prefijo}-${trasladoDetalle.consecutivo}`}
          subtitle={`${trasladoDetalle.comprobante} — ${trasladoDetalle.fecha_movimiento}`}
        />
        <Card className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Bodega Origen</p>
              <p className="font-semibold text-gray-800 dark:text-gray-200">{trasladoDetalle.bodega_origen}</p>
            </div>
            <div className="flex items-center gap-2">
              <ArrowRightIcon className="w-4 h-4 text-blue-500 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Bodega Destino</p>
                <p className="font-semibold text-gray-800 dark:text-gray-200">{trasladoDetalle.bodega_destino}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Estado</p>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${estadoColor}`}>
                {trasladoDetalle.estado}
              </span>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Observaciones</p>
              <p className="text-gray-700 dark:text-gray-300 text-xs">{trasladoDetalle.observaciones || "—"}</p>
            </div>
          </div>
        </Card>
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-800/80">
                {["Artículo","Unidad","Lote","Cantidad","Observación"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {trasladoDetalle.detalle.map((d, i) => (
                <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{d.nombre}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{d.unidad_medida}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono">
                      {d.lote || "Sin lote"}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-blue-600 dark:text-blue-400">{d.cantidad}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{d.observacion || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </motion.div>
    );
  }

  // ── Modo creación ─────────────────────────────────────────────
  const bodegaOrigenNombre  = bodegas.find(b => b.id === idBodegaOrigen)?.nombre;
  const bodegaDestinoNombre = bodegas.find(b => b.id === idBodegaDestino)?.nombre;

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
        message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">

        {/* Header */}
        <div className="flex items-start justify-between">
          <PageHeader title="Nuevo Traslado" subtitle="Mueve artículos entre bodegas" />
          <button
            onClick={() => navigate("/inventario/search-traslados")}
            className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors shadow-sm flex-shrink-0 mt-1"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            Cancelar
          </button>
        </div>

        {/* ── Bloque 1: Cabecera ── */}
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
              <label className={labelCls}>Bodega Origen *</label>
              <select
                value={idBodegaOrigen}
                onChange={e => { setIdBodegaOrigen(Number(e.target.value)); handleLimpiarArticulo(); }}
                className={inputCls}
              >
                <option value={0}>Seleccionar...</option>
                {bodegas.filter(b => b.id !== idBodegaDestino).map(b => (
                  <option key={b.id} value={b.id}>{b.nombre}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className={labelCls}>Bodega Destino *</label>
              <div className="flex items-center gap-2">
                <ArrowRightIcon className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <select
                  value={idBodegaDestino}
                  onChange={e => setIdBodegaDestino(Number(e.target.value))}
                  className={[inputCls, "flex-1"].join(" ")}
                >
                  <option value={0}>Seleccionar...</option>
                  {bodegas.filter(b => b.id !== idBodegaOrigen).map(b => (
                    <option key={b.id} value={b.id}>{b.nombre}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className={labelCls}>Fecha *</label>
              <input type="date" value={fechaMovimiento} onChange={e => setFechaMovimiento(e.target.value)} className={inputCls} />
            </div>
          </div>

          <div className="space-y-1">
            <label className={labelCls}>Observaciones</label>
            <input
              type="text"
              value={observaciones}
              onChange={e => setObservaciones(e.target.value)}
              placeholder="Observaciones del traslado (opcional)"
              className={inputCls}
            />
          </div>
        </Card>

        {/* ── Bloque 2: Buscar artículo + lote + cantidad ── */}
        <Card className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800 mb-4">
            Agregar artículo al traslado
          </p>

          {!idBodegaOrigen && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 mb-4">
              <ExclamationTriangleIcon className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Selecciona la bodega origen para buscar artículos con existencias disponibles
              </p>
            </div>
          )}

          {/* Buscador — modoTraslado: solo selecciona, no muestra precio/impuesto */}
          <ArticuloSearchPanel
            idBodega={idBodegaOrigen}
            impuestos={[]}
            disabled={!idBodegaOrigen}
            modoTraslado
            onAgregar={handleArticuloSeleccionado}
          />

          {/* Campos de lote + cantidad — aparecen al seleccionar artículo */}
          <AnimatePresence>
            {articulo && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 space-y-4">

                  {/* Chip artículo */}
                  <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border-2 border-blue-200 dark:border-blue-800">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center flex-shrink-0">
                        <CheckCircleSolid className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide leading-none mb-0.5">
                          Artículo seleccionado
                        </p>
                        <p className="text-sm font-bold text-blue-900 dark:text-blue-100 truncate">{articulo.nombre}</p>
                        <p className="text-xs text-blue-500 dark:text-blue-400 font-mono">{articulo.codigo} · {articulo.unidad_medida}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleLimpiarArticulo}
                      className="p-1.5 rounded-md text-blue-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Lote · Stock · Cantidad */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">

                    {/* Selector lote */}
                    <div className="space-y-1">
                      <label className={labelCls}>
                        Lote *
                        {cargandoLotes && (
                          <span className="inline-block w-3 h-3 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin ml-1" />
                        )}
                      </label>
                      {!cargandoLotes && lotes.length === 0 ? (
                        <div className="h-9 px-3 flex items-center gap-2 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-xs text-red-500 dark:text-red-400">
                          <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" />
                          Sin existencias en bodega origen
                        </div>
                      ) : (
                        <select
                          value={loteSeleccionado}
                          onChange={e => handleCambioLote(e.target.value)}
                          className={inputCls}
                          disabled={cargandoLotes}
                        >
                          <option value="">Seleccionar lote...</option>
                          {lotes.map(l => (
                            <option key={l.lote} value={l.lote}>
                              {l.lote === "" ? "Sin lote" : l.lote} — Stock: {l.stock_actual} {articulo.unidad_medida}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Existencias */}
                    <div className="space-y-1">
                      <label className={labelCls}>Existencias en bodega origen</label>
                      <div className={[
                        "h-9 px-3 flex items-center text-sm rounded-lg border font-semibold",
                        stockLote > 0
                          ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800/40 text-green-700 dark:text-green-400"
                          : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400",
                      ].join(" ")}>
                        {loteSeleccionado !== "" ? `${stockLote} ${articulo.unidad_medida}` : "—"}
                      </div>
                      {loteSeleccionado && stockLote > 0 && Number(cantidad) > 0 && (
                        <div className="h-1 w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${Number(cantidad) > stockLote ? "bg-red-500" : "bg-blue-500"}`}
                            style={{ width: `${Math.min((Number(cantidad) / stockLote) * 100, 100)}%` }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Cantidad */}
                    <div className="space-y-1">
                      <label className={labelCls}>
                        Cantidad * <span className="text-gray-400">({articulo.unidad_medida})</span>
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.001"
                        value={cantidad}
                        onChange={e => { setCantidad(parseFloat(e.target.value) || ""); setErrorLinea(""); }}
                        placeholder="0"
                        disabled={!loteSeleccionado && lotes.length > 0}
                        className={[
                          inputCls,
                          Number(cantidad) > stockLote && stockLote > 0 ? "border-red-400 focus:ring-red-400/20" : "",
                        ].join(" ")}
                      />
                    </div>
                  </div>

                  {/* Observación de línea */}
                  <input
                    type="text"
                    value={obsLinea}
                    onChange={e => setObsLinea(e.target.value)}
                    placeholder="Observación del artículo (opcional)"
                    className={[inputCls, "h-8 text-xs"].join(" ")}
                  />

                  {/* Error línea */}
                  <AnimatePresence>
                    {errorLinea && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1"
                      >
                        <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
                        {errorLinea}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  {/* Botón agregar */}
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleAgregarLinea}
                    disabled={lotes.length === 0}
                    className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
                  >
                    <PlusIcon className="w-4 h-4" />
                    Agregar al traslado
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        {/* ── Bloque 3: Tabla de artículos agregados ── */}
        <Card className="overflow-hidden bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Artículos a trasladar
              {lineas.length > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-full text-xs font-medium">
                  {lineas.length}
                </span>
              )}
            </p>
            {bodegaOrigenNombre && bodegaDestinoNombre && (
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span className="font-medium text-gray-700 dark:text-gray-300">{bodegaOrigenNombre}</span>
                <ArrowRightIcon className="w-3.5 h-3.5 text-blue-500" />
                <span className="font-medium text-gray-700 dark:text-gray-300">{bodegaDestinoNombre}</span>
              </div>
            )}
          </div>

          {lineas.length === 0 ? (
            <div className="py-12 flex flex-col items-center gap-2 text-gray-300 dark:text-gray-600">
              <ArrowRightIcon className="w-8 h-8" />
              <p className="text-sm">Aún no has agregado artículos al traslado</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800/80">
                      {["Artículo","Unidad","Lote","Cantidad","Stock Origen","Observación",""].map(h => (
                        <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <AnimatePresence>
                      {lineas.map((l, i) => (
                        <motion.tr key={i}
                          initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
                        >
                          <td className="px-4 py-2.5 font-medium text-gray-800 dark:text-gray-200">{l.nombre}</td>
                          <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">{l.unidad_medida}</td>
                          <td className="px-4 py-2.5">
                            <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs font-mono text-gray-600 dark:text-gray-300">
                              {l.lote === "" ? "Sin lote" : l.lote}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-blue-600 dark:text-blue-400">{l.cantidad}</td>
                          <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">{l.stock_origen}</td>
                          <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">{l.observacion || "—"}</td>
                          <td className="px-4 py-2.5">
                            <button
                              onClick={() => setLineas(prev => prev.filter((_, idx) => idx !== i))}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            >
                              <TrashIcon className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
                <AnimatePresence>
                  {errorMsg && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1 mr-auto">
                      <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" />
                      {errorMsg}
                    </motion.p>
                  )}
                </AnimatePresence>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleGuardar}
                  disabled={guardando}
                  className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  {guardando
                    ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <CheckCircleIcon className="w-4 h-4" />
                  }
                  {guardando ? "Guardando..." : "Registrar Traslado"}
                </motion.button>
              </div>
            </>
          )}
        </Card>

      </motion.div>
    </>
  );
};

export default NewTrasladoPage;