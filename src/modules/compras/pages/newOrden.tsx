import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  PlusIcon, TrashIcon, MagnifyingGlassIcon,
  ArrowLeftIcon, CheckBadgeIcon, XCircleIcon,
  DocumentTextIcon, ShoppingCartIcon, TruckIcon,
} from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";

import Toast, { useToast } from "@/shared/components/common/toast.tsx";
import Card from "@/shared/components/ui/Card.tsx";
import {
  GetOrdenByIDApi, RegisterOrdenApi, UpdateOrdenApi,
  AprobarOrdenApi, AnularOrdenApi,
  GetReferenciasOrdenApi, SearchArticulosOrdenApi,
} from "../api";
import {
  ItemOrden, OrdenCompraRequest,
  ReferenciasOrden, RefArticuloCompra,
  ESTADO_BADGE, ESTADO_LABEL, EstadoOrden,
} from "../type";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const uid  = () => Math.random().toString(36).slice(2);
const r2   = (n: number) => Math.round(n * 100) / 100;
const fmt  = (n: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 }).format(n);

const calcItem = (base: Omit<ItemOrden, "valor_descuento" | "valor_iva" | "valor_total">): ItemOrden => {
  const bruto = base.cantidad_ordenada * base.precio_unitario;
  const desc  = r2(bruto * base.descuento_porcentaje / 100);
  const neto  = bruto - desc;
  const iva   = r2(neto * base.porcentaje_iva / 100);
  return { ...base, valor_descuento: desc, valor_iva: iva, valor_total: r2(neto + iva) };
};

const EMPTY_ITEM = (): ItemOrden => calcItem({
  _key: uid(), id_articulo: 0,
  codigo_articulo: "", nombre_articulo: "",
  id_unidad_medida: 0, unidad_medida: "",
  cantidad_ordenada: 1, precio_unitario: 0,
  descuento_porcentaje: 0, id_impuesto_iva: undefined,
  porcentaje_iva: 0, nombre_impuesto: "", observacion: "",
});

const IC = "w-full px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 \
bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 \
focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors";

const LC = "block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1";

// ─── Componente ───────────────────────────────────────────────────────────────

const NewOrdenPage: React.FC = () => {
  const { id }   = useParams<{ id: string }>();
  const navigate  = useNavigate();
  const { toast, showToast, hideToast } = useToast();
  const isEdit    = Boolean(id);

  // Referencias
  const [refs, setRefs] = useState<ReferenciasOrden>({
    comprobantes: [], proveedores: [], bodegas: [], impuestos: [], unidades: [],
  });

  // Encabezado
  const [idComprobante,   setIdComprobante]   = useState(0);
  const [idProveedor,     setIdProveedor]     = useState(0);
  const [idBodega,        setIdBodega]        = useState(0);
  const [fechaEntrega,    setFechaEntrega]    = useState("");
  const [valorFlete,      setValorFlete]      = useState(0);
  const [idImpFlete,      setIdImpFlete]      = useState<number | undefined>();
  const [docSoporte,      setDocSoporte]      = useState("");
  const [observaciones,   setObservaciones]   = useState("");

  // Modo edición
  const [estado,          setEstado]          = useState<EstadoOrden>("PENDIENTE_AUTORIZACION");
  const [numeroOrden,     setNumeroOrden]     = useState("");
  const [idMovComp,       setIdMovComp]       = useState(0);

  // Items
  const [items, setItems] = useState<ItemOrden[]>([EMPTY_ITEM()]);

  // Buscador de artículos
  const [searchQ,      setSearchQ]      = useState("");
  const [searchResults,setSearchResults]= useState<RefArticuloCompra[]>([]);
  const [searchIdx,    setSearchIdx]    = useState<number | null>(null);
  const [isSearching,  setIsSearching]  = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  // Modal anular
  const [showAnular, setShowAnular] = useState(false);
  const [motivo,     setMotivo]     = useState("");

  const [isSaving, setIsSaving] = useState(false);

  // ── Cargar referencias ──────────────────────────────────────────────────────
  useEffect(() => {
    GetReferenciasOrdenApi()
      .then(setRefs)
      .catch(() => showToast("error", "Error", "No se pudieron cargar las referencias."));
  }, []);

  // ── Cargar orden existente ──────────────────────────────────────────────────
  useEffect(() => {
    if (!isEdit || !id) return;
    GetOrdenByIDApi(parseInt(id)).then((o) => {
      setIdComprobante(0); // el comprobante no se puede cambiar al editar
      setIdProveedor(o.id_proveedor);
      setIdBodega(o.id_bodega_destino);
      setFechaEntrega(o.fecha_entrega_est);
      setDocSoporte(o.documento_soporte);
      setObservaciones(o.observaciones);
      setValorFlete(o.valor_flete);
      setEstado(o.estado as EstadoOrden);
      setNumeroOrden(o.numero_orden);
      setIdMovComp(o.id_mov_comprobante);
      setItems(o.detalle.map((d) => calcItem({
        _key: uid(),
        id_articulo:          d.id_articulo,
        codigo_articulo:      d.codigo_articulo,
        nombre_articulo:      d.nombre_articulo,
        id_unidad_medida:     d.id_unidad_medida,
        unidad_medida:        d.unidad_medida,
        cantidad_ordenada:    d.cantidad_ordenada,
        precio_unitario:      d.precio_unitario,
        descuento_porcentaje: d.descuento_porcentaje,
        id_impuesto_iva:      d.id_impuesto_iva,
        porcentaje_iva:       d.porcentaje_iva,
        nombre_impuesto:      d.nombre_impuesto,
        observacion:          d.observacion,
      })));
    }).catch(() => showToast("error", "Error", "No se pudo cargar la orden."));
  }, [id]);

  // ── Cerrar dropdown ─────────────────────────────────────────────────────────
  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setSearchIdx(null); setSearchResults([]);
      }
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  // ── Buscar artículos ────────────────────────────────────────────────────────
  useEffect(() => {
    if (searchIdx === null || searchQ.length < 2) { setSearchResults([]); return; }
    const t = setTimeout(async () => {
      setIsSearching(true);
      try { setSearchResults(await SearchArticulosOrdenApi(searchQ)); }
      catch { setSearchResults([]); }
      finally { setIsSearching(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [searchQ, searchIdx]);

  // ── Seleccionar artículo ────────────────────────────────────────────────────
  const selectArt = (idx: number, art: RefArticuloCompra) => {
    updateItem(idx, {
      id_articulo: art.id, codigo_articulo: art.codigo,
      nombre_articulo: art.nombre, id_unidad_medida: art.id_unidad,
      unidad_medida: art.unidad_medida,
    });
    setSearchIdx(null); setSearchQ(""); setSearchResults([]);
  };

  // ── Seleccionar impuesto para un item ───────────────────────────────────────
  const selectImpuesto = (idx: number, idImp: number) => {
    const imp = refs.impuestos.find((i) => i.id === idImp);
    updateItem(idx, {
      id_impuesto_iva: idImp || undefined,
      porcentaje_iva:  imp?.porcentaje ?? 0,
      nombre_impuesto: imp?.nombre ?? "",
    });
  };

  // ── Gestión de items ────────────────────────────────────────────────────────
  const updateItem = (idx: number, patch: Partial<ItemOrden>) =>
    setItems((prev) => prev.map((it, i) => i === idx ? calcItem({ ...it, ...patch }) : it));

  const addItem    = () => setItems((p) => [...p, EMPTY_ITEM()]);
  const removeItem = (idx: number) => setItems((p) => p.filter((_, i) => i !== idx));

  // ── Totales ─────────────────────────────────────────────────────────────────
  const totales = useMemo(() => {
    const subtotal  = r2(items.reduce((s, i) => s + i.cantidad_ordenada * i.precio_unitario, 0));
    const descuento = r2(items.reduce((s, i) => s + i.valor_descuento, 0));
    const iva       = r2(items.reduce((s, i) => s + i.valor_iva, 0));
    const impFlete  = refs.impuestos.find((i) => i.id === idImpFlete);
    const ivaFlete  = r2(valorFlete * (impFlete?.porcentaje ?? 0) / 100);
    const total     = r2(subtotal - descuento + iva + valorFlete + ivaFlete);
    return { subtotal, descuento, iva, ivaFlete, total };
  }, [items, valorFlete, idImpFlete, refs.impuestos]);

  // ── Validaciones y guardar ───────────────────────────────────────────────────
  const handleSave = async () => {
    if (!isEdit && !idComprobante) { showToast("error", "Falta", "Selecciona el comprobante."); return; }
    if (!idProveedor)              { showToast("error", "Falta", "Selecciona el proveedor.");   return; }
    if (!idBodega)                 { showToast("error", "Falta", "Selecciona la bodega destino."); return; }
    if (items.some((i) => !i.id_articulo)) {
      showToast("error", "Falta", "Todos los ítems deben tener un artículo seleccionado."); return;
    }

    setIsSaving(true);
    try {
      const payload: OrdenCompraRequest = {
        id_comprobante:    idComprobante,
        id_proveedor:      idProveedor,
        id_bodega_destino: idBodega,
        fecha_entrega_est: fechaEntrega || undefined,
        valor_flete:       valorFlete,
        id_impuesto_flete: idImpFlete,
        observaciones,
        documento_soporte: docSoporte,
        detalle: items.map((i) => ({
          id_articulo:          i.id_articulo,
          id_unidad_medida:     i.id_unidad_medida,
          cantidad_ordenada:    i.cantidad_ordenada,
          precio_unitario:      i.precio_unitario,
          descuento_porcentaje: i.descuento_porcentaje,
          id_impuesto_iva:      i.id_impuesto_iva,
          observacion:          i.observacion,
        })),
      };

      if (isEdit && id) {
        await UpdateOrdenApi(parseInt(id), payload);
        sessionStorage.setItem("formSuccess", "Orden de compra actualizada exitosamente");
      } else {
        await RegisterOrdenApi(payload);
        sessionStorage.setItem("formSuccess", "Orden de compra registrada exitosamente");
      }
      navigate("/compras/ordenes/search-orden-compra");
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.error || "Error al guardar la orden.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAprobar = async () => {
    if (!id) return;
    try {
      await AprobarOrdenApi(parseInt(id));
      setEstado("AUTORIZADO");
      showToast("success", "Autorizada", "La orden fue autorizada exitosamente.");
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.error || "No se pudo autorizar la orden.");
    }
  };

  const handleAnular = async () => {
    if (!id || !motivo.trim()) { showToast("error", "Falta", "Ingresa el motivo."); return; }
    try {
      await AnularOrdenApi(parseInt(id), motivo);
      setShowAnular(false);
      navigate("/compras/ordenes-compra");
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.error || "No se pudo anular la orden.");
    }
  };

  const canEdit    = !isEdit || estado === "BORRADOR" || estado === "PENDIENTE_AUTORIZACION";
  const canAprobar = isEdit && estado === "PENDIENTE_AUTORIZACION";
  const canAnular  = isEdit && estado !== "ANULADO" && estado !== "APLICADO";

  // ─── RENDER ──────────────────────────────────────────────────────────────────

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
             message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }} className="space-y-5 pb-10">

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/compras/ordenes-compra")}
              className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <ArrowLeftIcon className="h-5 w-5 text-gray-500" />
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600
                  dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                  {isEdit ? `Orden ${numeroOrden}` : "Nueva Orden de Compra"}
                </h1>
                {isEdit && (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${ESTADO_BADGE[estado]}`}>
                    {ESTADO_LABEL[estado]}
                  </span>
                )}
              </div>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                {isEdit
                  ? "Detalle y gestión de la orden de compra"
                  : "Completa los datos para registrar la orden al proveedor"}
              </p>
            </div>
          </div>

          {/* Acciones */}
          <div className="flex items-center gap-2 flex-wrap">
            {canAprobar && (
              <button onClick={handleAprobar}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600
                  text-white text-sm font-semibold transition-all shadow-sm">
                <CheckBadgeIcon className="h-4 w-4" /> Autorizar
              </button>
            )}
            {canAnular && (
              <button onClick={() => setShowAnular(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600
                  text-white text-sm font-semibold transition-all">
                <XCircleIcon className="h-4 w-4" /> Anular
              </button>
            )}
            {canEdit && (
              <button onClick={handleSave} disabled={isSaving}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700
                  disabled:opacity-50 text-white text-sm font-semibold transition-all">
                {isSaving ? (
                  <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg> Guardando…</>
                ) : (
                  <><DocumentTextIcon className="h-4 w-4" />{isEdit ? "Actualizar" : "Registrar orden"}</>
                )}
              </button>
            )}
          </div>
        </div>

        {/* ── SECCIÓN 1: Información general ──────────────────────────────────── */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-5">
            <DocumentTextIcon className="h-5 w-5 text-blue-500" />
            <h2 className="font-semibold text-gray-900 dark:text-white">Información general</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* Comprobante — solo en creación */}
            {!isEdit && (
              <div>
                <label className={LC}>Comprobante *</label>
                <select value={idComprobante} onChange={(e) => setIdComprobante(+e.target.value)}
                  className={IC}>
                  <option value={0}>Seleccionar...</option>
                  {refs.comprobantes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.prefijo_comprobante} — {c.nombre_comprobante}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Proveedor */}
            <div>
              <label className={LC}>Proveedor *</label>
              <select value={idProveedor} onChange={(e) => setIdProveedor(+e.target.value)}
                disabled={!canEdit} className={IC}>
                <option value={0}>Seleccionar...</option>
                {refs.proveedores.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre_razon}</option>
                ))}
              </select>
            </div>

            {/* Bodega destino */}
            <div>
              <label className={LC}>Bodega destino *</label>
              <select value={idBodega} onChange={(e) => setIdBodega(+e.target.value)}
                disabled={!canEdit} className={IC}>
                <option value={0}>Seleccionar...</option>
                {refs.bodegas.map((b) => (
                  <option key={b.id} value={b.id}>{b.codigo} — {b.nombre}</option>
                ))}
              </select>
            </div>

            {/* Fecha entrega estimada */}
            <div>
              <label className={LC}>Fecha entrega estimada</label>
              <input type="date" value={fechaEntrega}
                onChange={(e) => setFechaEntrega(e.target.value)}
                disabled={!canEdit} className={IC} />
            </div>

            {/* Documento soporte */}
            <div>
              <label className={LC}>Documento soporte</label>
              <input type="text" value={docSoporte}
                onChange={(e) => setDocSoporte(e.target.value)}
                disabled={!canEdit} placeholder="N° de cotización, referencia..."
                className={IC} />
            </div>

            {/* Flete */}
            <div>
              <label className={LC}>Valor flete</label>
              <input type="number" min={0} step={1} value={valorFlete}
                onChange={(e) => setValorFlete(+e.target.value)}
                disabled={!canEdit} placeholder="0" className={IC} />
            </div>

            {/* Impuesto sobre flete */}
            <div>
              <label className={LC}>IVA del flete</label>
              <select value={idImpFlete ?? 0}
                onChange={(e) => setIdImpFlete(+e.target.value || undefined)}
                disabled={!canEdit} className={IC}>
                <option value={0}>Sin IVA</option>
                {refs.impuestos.map((i) => (
                  <option key={i.id} value={i.id}>{i.nombre} ({i.porcentaje}%)</option>
                ))}
              </select>
            </div>

          </div>

          {/* Observaciones */}
          <div className="mt-4">
            <label className={LC}>Observaciones</label>
            <textarea rows={2} value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              disabled={!canEdit}
              placeholder="Instrucciones adicionales para el proveedor..."
              className={`${IC} resize-none`} />
          </div>
        </Card>

        {/* ── SECCIÓN 2: Artículos ─────────────────────────────────────────────── */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <ShoppingCartIcon className="h-5 w-5 text-emerald-500" />
              <h2 className="font-semibold text-gray-900 dark:text-white">Artículos</h2>
              <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800
                text-gray-500 dark:text-gray-400 text-xs font-semibold tabular-nums">
                {items.length}
              </span>
            </div>
            {canEdit && (
              <button onClick={addItem}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed
                  border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400
                  hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400
                  text-xs font-medium transition-colors">
                <PlusIcon className="h-4 w-4" /> Agregar artículo
              </button>
            )}
          </div>

          <div className="overflow-x-auto" ref={dropRef}>
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700">
                  {["#","Artículo","Unidad","Cant.","Precio unit.","% Desc.","IVA","Total",""].map((h) => (
                    <th key={h} className="text-left px-3 py-2.5 font-semibold
                      text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {items.map((item, idx) => (
                  <tr key={item._key}
                    className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">

                    <td className="px-3 py-2 text-gray-400 font-mono tabular-nums">{idx + 1}</td>

                    {/* Artículo con buscador */}
                    <td className="px-2 py-2 min-w-[240px]">
                      {canEdit ? (
                        <div className="relative">
                          <div className="relative">
                            <input type="text"
                              value={searchIdx === idx ? searchQ : item.nombre_articulo}
                              onFocus={() => { setSearchIdx(idx); setSearchQ(""); }}
                              onChange={(e) => { setSearchIdx(idx); setSearchQ(e.target.value); }}
                              placeholder="Buscar artículo..."
                              className={`${IC} pr-8`} />
                            <MagnifyingGlassIcon className="h-3.5 w-3.5 text-gray-400
                              absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                          {item.codigo_articulo && (
                            <p className="text-[10px] text-gray-400 mt-0.5 font-mono px-0.5">
                              {item.codigo_articulo}
                            </p>
                          )}
                          <AnimatePresence>
                            {searchIdx === idx && (searchResults.length > 0 || isSearching) && (
                              <motion.div
                                initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }} transition={{ duration: 0.12 }}
                                className="absolute z-50 left-0 right-0 top-full mt-1
                                  bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700
                                  rounded-xl shadow-xl max-h-48 overflow-y-auto">
                                {isSearching ? (
                                  <p className="px-3 py-2.5 text-xs text-gray-400">Buscando…</p>
                                ) : (
                                  searchResults.map((art) => (
                                    <button key={art.id} onMouseDown={() => selectArt(idx, art)}
                                      className="w-full text-left px-3 py-2.5 hover:bg-blue-50
                                        dark:hover:bg-blue-900/20 transition-colors
                                        border-b border-gray-100 dark:border-gray-800 last:border-0">
                                      <p className="font-medium text-gray-800 dark:text-gray-200 text-xs">{art.nombre}</p>
                                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                                        {art.codigo} · {art.unidad_medida}
                                      </p>
                                    </button>
                                  ))
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ) : (
                        <div>
                          <p className="font-medium text-gray-800 dark:text-gray-200">{item.nombre_articulo}</p>
                          <p className="text-[10px] text-gray-400 font-mono">{item.codigo_articulo}</p>
                        </div>
                      )}
                    </td>

                    {/* Unidad */}
                    <td className="px-2 py-2 min-w-[110px]">
                      {canEdit ? (
                        <select value={item.id_unidad_medida}
                          onChange={(e) => {
                            const u = refs.unidades.find((u) => u.id === +e.target.value);
                            updateItem(idx, { id_unidad_medida: +e.target.value, unidad_medida: u?.nombre ?? "" });
                          }}
                          className={IC}>
                          <option value={0}>—</option>
                          {refs.unidades.map((u) => (
                            <option key={u.id} value={u.id}>{u.nombre}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="px-2 py-0.5 rounded-lg text-[11px] font-medium
                          bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">
                          {item.unidad_medida}
                        </span>
                      )}
                    </td>

                    {/* Cantidad */}
                    <td className="px-2 py-2 w-24">
                      <input type="number" min={0.001} step={1} value={item.cantidad_ordenada}
                        onChange={(e) => updateItem(idx, { cantidad_ordenada: +e.target.value })}
                        disabled={!canEdit} className={`${IC} tabular-nums`} />
                    </td>

                    {/* Precio unitario */}
                    <td className="px-2 py-2 w-32">
                      <input type="number" min={0} step={1} value={item.precio_unitario}
                        onChange={(e) => updateItem(idx, { precio_unitario: +e.target.value })}
                        disabled={!canEdit} className={`${IC} tabular-nums`} />
                    </td>

                    {/* % Descuento */}
                    <td className="px-2 py-2 w-20">
                      <input type="number" min={0} max={100} step={0.01}
                        value={item.descuento_porcentaje}
                        onChange={(e) => updateItem(idx, { descuento_porcentaje: +e.target.value })}
                        disabled={!canEdit} className={`${IC} tabular-nums`} />
                    </td>

                    {/* IVA (select de impuesto) */}
                    <td className="px-2 py-2 min-w-[130px]">
                      {canEdit ? (
                        <select value={item.id_impuesto_iva ?? 0}
                          onChange={(e) => selectImpuesto(idx, +e.target.value)}
                          className={IC}>
                          <option value={0}>Sin IVA</option>
                          {refs.impuestos.map((i) => (
                            <option key={i.id} value={i.id}>{i.nombre} ({i.porcentaje}%)</option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {item.nombre_impuesto || "—"}
                        </span>
                      )}
                    </td>

                    {/* Total línea */}
                    <td className="px-3 py-2 font-semibold text-gray-800 dark:text-gray-200
                      tabular-nums whitespace-nowrap text-right">
                      {fmt(item.valor_total)}
                    </td>

                    {/* Eliminar */}
                    <td className="px-2 py-2">
                      {canEdit && items.length > 1 && (
                        <button onClick={() => removeItem(idx)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-500
                            hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totales */}
          <div className="mt-6 flex justify-end">
            <div className="w-full max-w-xs space-y-2">
              <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium">{fmt(totales.subtotal)}</span>
              </div>
              {totales.descuento > 0 && (
                <div className="flex justify-between text-sm text-red-600 dark:text-red-400">
                  <span>Descuento</span>
                  <span className="tabular-nums font-medium">— {fmt(totales.descuento)}</span>
                </div>
              )}
              {totales.iva > 0 && (
                <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
                  <span>IVA artículos</span>
                  <span className="tabular-nums font-medium">{fmt(totales.iva)}</span>
                </div>
              )}
              {valorFlete > 0 && (
                <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-1">
                    <TruckIcon className="h-3.5 w-3.5" />
                    <span>Flete{totales.ivaFlete > 0 ? ` + IVA` : ""}</span>
                  </div>
                  <span className="tabular-nums font-medium">{fmt(valorFlete + totales.ivaFlete)}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-2.5 border-t-2
                border-gray-200 dark:border-gray-700">
                <span className="font-bold text-base text-gray-900 dark:text-white">Total orden</span>
                <span className="text-xl font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                  {fmt(totales.total)}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* Botones al pie */}
        {canEdit && (
          <div className="flex justify-end gap-3">
            <button onClick={() => navigate("/compras/ordenes-compra")}
              className="px-5 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-600
                text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800
                font-medium transition-colors">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={isSaving}
              className="px-6 py-2.5 text-sm rounded-xl bg-blue-600 hover:bg-blue-700
                disabled:opacity-50 text-white font-semibold transition-all flex items-center gap-2">
              {isSaving ? "Guardando…" : isEdit ? "Actualizar orden" : "Registrar orden"}
            </button>
          </div>
        )}
      </motion.div>

      {/* Modal anulación */}
      <AnimatePresence>
        {showAnular && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.45)" }}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }} transition={{ duration: 0.2 }}
              className="bg-white dark:bg-gray-900 rounded-2xl p-6 w-full max-w-md shadow-2xl">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Anular orden</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                Ingresa el motivo de anulación. Esta acción no puede deshacerse.
              </p>
              <label className={LC}>Motivo *</label>
              <textarea rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)}
                placeholder="Describe el motivo..."
                className={`${IC} resize-none mb-4`} />
              <div className="flex gap-3 justify-end">
                <button onClick={() => setShowAnular(false)}
                  className="px-4 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-600
                    text-gray-600 dark:text-gray-400 hover:bg-gray-50 font-medium transition-colors">
                  Cancelar
                </button>
                <button onClick={handleAnular}
                  className="px-5 py-2 text-sm rounded-xl bg-red-500 hover:bg-red-600
                    text-white font-semibold transition-colors">
                  Confirmar anulación
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default NewOrdenPage;