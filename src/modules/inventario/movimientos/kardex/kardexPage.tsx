import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  ArrowDownTrayIcon,
  TableCellsIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";
import {
  Document, Page, Text, View, StyleSheet,
  PDFDownloadLink, Image,
} from "@react-pdf/renderer";
import { exportarExcelProfesional } from "./exportExcel.tsx";

import PageHeader          from "../../../../shared/components/common/pageHeader";
import Card                from "../../../../shared/components/ui/Card";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import { searchArticulosApi, SearchArticuloResult } from "../../search/search.api";
import { GetKardexApi, GetLotesKardexApi }           from "./api";
import { KardexResponse, KardexFila, RefBodegaKardex, RefLoteKardex } from "./type";
import api from "../../../../services/axios";

// ─────────────────────────────────────────────────────────────
// UTILIDADES
// ─────────────────────────────────────────────────────────────

const fmt = (v: number | undefined | null) => {
  const n = Number(v ?? 0);
  if (isNaN(n)) return "0,0000";
  return new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: 4, maximumFractionDigits: 4,
  }).format(n);
};

const fmtCOP = (v: number | undefined | null) => {
  const n = Number(v ?? 0);
  if (isNaN(n) || n === 0) return "—";
  return new Intl.NumberFormat("es-CO", {
    style: "currency", currency: "COP", minimumFractionDigits: 2,
  }).format(n);
};

// Deriva la clase visual a partir del tipo_movimiento si no viene del backend
const derivarClase = (tipo: string): string => {
  const t = tipo.toLowerCase();
  if (t.includes("saldo inicial") || t.includes("saldo_inicial")) return "saldo_inicial";
  if (t.includes("entrada"))          return "entrada";
  if (t.includes("baja"))             return "baja";
  if (t.includes("traslado salida") || t.includes("traslado (−)")) return "traslado_salida";
  if (t.includes("traslado entrada") || t.includes("traslado (+)")) return "traslado_entrada";
  if (t.includes("traslado"))         return "traslado_entrada";
  if (t.includes("despacho"))         return "despacho";
  return "saldo_inicial";
};

// Normaliza cada fila al contrato visual interno
interface FilaNorm {
  fila:           number;
  fecha:          string;
  tipo_movimiento:string;
  clase:          string;
  documento:      string;
  referencia:     string;
  entrada:        number;
  salida:         number;
  saldo:          number;
  costo_unitario: number;
  estado:         string;
  es_anulado:     boolean;
}

const normalizarFila = (f: KardexFila): FilaNorm => {
  const clase = f.clase?.trim()
    ? f.clase.trim()
    : derivarClase(f.tipo_movimiento ?? "");

  return {
    fila:            f.fila_orden         ?? 0,
    fecha:           f.fecha              ?? "",
    tipo_movimiento: f.tipo_movimiento    ?? "",
    clase,
    documento:       f.documento          ?? "",
    referencia:      f.referencia_externa ?? "",
    entrada:         Number(f.cantidad_entrada ?? 0),
    salida:          Number(f.cantidad_salida  ?? 0),
    saldo:           Number(f.saldo_cantidad   ?? 0),
    costo_unitario:  Number(f.costo_unitario   ?? 0),
    estado:          f.es_anulado ? "Anulado" : (f.tipo_movimiento ?? ""),
    es_anulado:      f.es_anulado ?? false,
  };
};

// ─────────────────────────────────────────────────────────────
// CONFIGURACIÓN DE COLORES POR CLASE
// ─────────────────────────────────────────────────────────────
interface ClaseCfg {
  row:    string;
  badge:  string;
  label:  string;
  dot:    string;
  pdfBg:  string;
  icon:   string;
}

const claseConfig: Record<string, ClaseCfg> = {
  entrada:          { row: "bg-emerald-50 dark:bg-emerald-950/30", badge: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300", label: "Entrada",       dot: "bg-emerald-500", pdfBg: "#d1fae5", icon: "↑" },
  baja:             { row: "bg-red-50     dark:bg-red-950/30",     badge: "bg-red-100     dark:bg-red-900/50     text-red-800     dark:text-red-300",     label: "Baja",          dot: "bg-red-500",     pdfBg: "#fee2e2", icon: "↓" },
  traslado_salida:  { row: "bg-amber-50   dark:bg-amber-950/30",   badge: "bg-amber-100   dark:bg-amber-900/50   text-amber-800   dark:text-amber-300",   label: "Traslado (−)",  dot: "bg-amber-500",   pdfBg: "#fef3c7", icon: "→" },
  traslado_entrada: { row: "bg-blue-50    dark:bg-blue-950/30",    badge: "bg-blue-100    dark:bg-blue-900/50    text-blue-800    dark:text-blue-300",    label: "Traslado (+)",  dot: "bg-blue-500",    pdfBg: "#dbeafe", icon: "←" },
  despacho:         { row: "bg-purple-50  dark:bg-purple-950/30",  badge: "bg-purple-100  dark:bg-purple-900/50  text-purple-800  dark:text-purple-300",  label: "Despacho",      dot: "bg-purple-500",  pdfBg: "#ede9fe", icon: "↓" },
  saldo_inicial:    { row: "bg-slate-100  dark:bg-slate-800/50",   badge: "bg-slate-200   dark:bg-slate-700      text-slate-700   dark:text-slate-300",   label: "Saldo Inicial", dot: "bg-slate-400",   pdfBg: "#f1f5f9", icon: "=" },
};
const claseDefault = claseConfig.saldo_inicial;

// ─────────────────────────────────────────────────────────────
// PDF
// ─────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  page:        { padding: 28, fontSize: 7.5, fontFamily: "Helvetica", color: "#1a1a1a" },
  header:      { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, borderBottomWidth: 2, borderBottomColor: "#1e3a5f", paddingBottom: 8 },
  hLeft:       { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  logo:        { width: 46, height: 46, objectFit: "contain" },
  title:       { fontSize: 15, fontFamily: "Helvetica-Bold", color: "#1e3a5f" },
  subtitle:    { fontSize: 8,  fontFamily: "Helvetica-Bold", color: "#1e3a5f", marginTop: 2 },
  hRight:      { alignItems: "flex-end", minWidth: 170 },
  empName:     { fontSize: 8.5, fontFamily: "Helvetica-Bold", textAlign: "right", color: "#1a1a2e" },
  empInfo:     { fontSize: 7, textAlign: "right", color: "#555", marginTop: 1 },
  ficha:       { flexDirection: "row", gap: 8, marginBottom: 8 },
  fichaCard:   { flex: 1, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 3, padding: 6 },
  fichaTitle:  { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#6b7280", textTransform: "uppercase", marginBottom: 3, letterSpacing: 0.5 },
  fichaRow:    { flexDirection: "row", marginBottom: 2 },
  fichaLabel:  { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#374151", width: 70, flexShrink: 0 },
  fichaValue:  { fontSize: 7, color: "#1f2937", flex: 1 },
  th:          { flexDirection: "row", backgroundColor: "#1e3a5f", paddingVertical: 4, paddingHorizontal: 3, marginTop: 6 },
  thTxt:       { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#fff", textTransform: "uppercase" },
  tr:          { flexDirection: "row", paddingVertical: 3.5, paddingHorizontal: 3, borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  td:          { fontSize: 7 },
  cFecha:      { width: "9%"  },
  cTipo:       { width: "14%" },
  cDoc:        { width: "16%" },
  cRef:        { width: "17%" },
  cEnt:        { width: "10%", textAlign: "right" },
  cSal:        { width: "10%", textAlign: "right" },
  cSaldo:      { width: "12%", textAlign: "right" },
  cCosto:      { width: "12%", textAlign: "right" },
  totBox:      { flexDirection: "row", justifyContent: "flex-end", marginTop: 10 },
  totCard:     { width: 210, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 3, overflow: "hidden" },
  totRow:      { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  totRowFin:   { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, paddingHorizontal: 8, backgroundColor: "#1e3a5f" },
  tLbl:        { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#374151" },
  tVal:        { fontSize: 7, color: "#374151" },
  tLblF:       { fontSize: 8, fontFamily: "Helvetica-Bold", color: "#fff" },
  tValF:       { fontSize: 8, fontFamily: "Helvetica-Bold", color: "#fff" },
  footer:      { position: "absolute", bottom: 18, left: 28, right: 28, flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#e5e7eb", paddingTop: 3 },
  footerTxt:   { fontSize: 6.5, color: "#9ca3af" },
});

const KardexPDF = ({ data, totales }: { data: KardexResponse; totales: { entradas: number; salidas: number; saldo: number } }) => {
  const { empresa, cabecera, filas } = data;
  const filasNorm = filas.map(normalizarFila);

  return (
    <Document title={`KARDEX_${cabecera.codigo_articulo}`}>
      <Page size="A4" orientation="landscape" style={S.page}>

        <View style={S.header}>
          <View style={S.hLeft}>
            {empresa.logo_url
              ? <Image src={empresa.logo_url} style={S.logo} />
              : null
            }
            <View>
              <Text style={S.title}>KARDEX DE INVENTARIO</Text>
              <Text style={S.subtitle}>{cabecera.fecha_inicio} — {cabecera.fecha_fin}</Text>
            </View>
          </View>
          <View style={S.hRight}>
            <Text style={S.empName}>{empresa.razon_social}</Text>
            <Text style={S.empInfo}>NIT: {empresa.nit}-{empresa.dv}</Text>
            <Text style={S.empInfo}>{empresa.ciudad} ({empresa.departamento})</Text>
            <Text style={S.empInfo}>{empresa.direccion}</Text>
            {empresa.telefono && <Text style={S.empInfo}>Tel: {empresa.telefono}</Text>}
          </View>
        </View>

        <View style={S.ficha}>
          <View style={[S.fichaCard, { flex: 2 }]}>
            <Text style={S.fichaTitle}>Artículo</Text>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>CÓDIGO:</Text><Text style={S.fichaValue}>{cabecera.codigo_articulo}</Text></View>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>NOMBRE:</Text><Text style={S.fichaValue}>{cabecera.nombre_articulo}</Text></View>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>UNIDAD:</Text><Text style={S.fichaValue}>{cabecera.unidad_medida}</Text></View>
          </View>
          <View style={[S.fichaCard, { flex: 1 }]}>
            <Text style={S.fichaTitle}>Bodega / Lote</Text>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>BODEGA:</Text><Text style={S.fichaValue}>{cabecera.nombre_bodega}</Text></View>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>LOTE:</Text><Text style={S.fichaValue}>{cabecera.lote || "Todos los lotes"}</Text></View>
          </View>
        </View>

        <View style={S.th}>
          <Text style={[S.thTxt, S.cFecha]}>FECHA</Text>
          <Text style={[S.thTxt, S.cTipo]}>TIPO</Text>
          <Text style={[S.thTxt, S.cDoc]}>DOCUMENTO</Text>
          <Text style={[S.thTxt, S.cRef]}>REFERENCIA</Text>
          <Text style={[S.thTxt, S.cEnt]}>ENTRADA</Text>
          <Text style={[S.thTxt, S.cSal]}>SALIDA</Text>
          <Text style={[S.thTxt, S.cSaldo]}>SALDO</Text>
          <Text style={[S.thTxt, S.cCosto]}>COSTO/U</Text>
        </View>

        {filasNorm.map((f, i) => (
          <View key={i} style={[S.tr, {
            backgroundColor: f.es_anulado
              ? "#fef2f2"
              : ((claseConfig[f.clase] ?? claseDefault).pdfBg)
          }]}>
            <Text style={[S.td, S.cFecha]}>{f.fecha}</Text>
            <Text style={[S.td, S.cTipo]}>{f.es_anulado ? `${f.tipo_movimiento} ✕` : f.tipo_movimiento}</Text>
            <Text style={[S.td, S.cDoc]}>{f.documento}</Text>
            <Text style={[S.td, S.cRef]}>{f.referencia}</Text>
            <Text style={[S.td, S.cEnt]}>{f.fila === 0 ? "" : f.entrada > 0 ? fmt(f.entrada) : ""}</Text>
            <Text style={[S.td, S.cSal]}>{f.fila === 0 ? "" : f.salida  > 0 ? fmt(f.salida)  : ""}</Text>
            <Text style={[S.td, S.cSaldo, { fontFamily: "Helvetica-Bold" }]}>{fmt(f.saldo)}</Text>
            <Text style={[S.td, S.cCosto]}>{f.costo_unitario > 0 ? fmtCOP(f.costo_unitario) : ""}</Text>
          </View>
        ))}

        <View style={S.totBox}>
          <View style={S.totCard}>
            <View style={S.totRow}>
              <Text style={S.tLbl}>TOTAL ENTRADAS:</Text>
              <Text style={S.tVal}>{fmt(totales.entradas)}</Text>
            </View>
            <View style={S.totRow}>
              <Text style={S.tLbl}>TOTAL SALIDAS:</Text>
              <Text style={S.tVal}>{fmt(totales.salidas)}</Text>
            </View>
            <View style={S.totRowFin}>
              <Text style={S.tLblF}>SALDO FINAL:</Text>
              <Text style={S.tValF}>{fmt(totales.saldo)}</Text>
            </View>
          </View>
        </View>

        <View style={S.footer} fixed>
          <Text style={S.footerTxt}>{empresa.razon_social} — NIT: {empresa.nit}-{empresa.dv}</Text>
          <Text style={S.footerTxt} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};

// ─────────────────────────────────────────────────────────────
// EXPORTAR EXCEL (con encabezado de empresa)
// ─────────────────────────────────────────────────────────────


// ─────────────────────────────────────────────────────────────
// PÁGINA PRINCIPAL
// ─────────────────────────────────────────────────────────────
const KardexPage: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();

  // ── Formulario ────────────────────────────────────────────
  const [idArticulo,  setIdArticulo]  = useState<number | null>(null);
  const [idBodega,    setIdBodega]    = useState<number | null>(null);
  const [lote,        setLote]        = useState("");
  const [fechaInicio, setFechaInicio] = useState(() => {
    const d = new Date(); d.setDate(1);
    return d.toISOString().split("T")[0];
  });
  const [fechaFin, setFechaFin] = useState(
    () => new Date().toISOString().split("T")[0]
  );

  // ── Búsqueda artículo ─────────────────────────────────────
  const [terminoArticulo,  setTerminoArticulo]  = useState("");
  const [resultadosSearch, setResultadosSearch] = useState<SearchArticuloResult[]>([]);
  const [buscandoArticulo, setBuscandoArticulo] = useState(false);
  const [showDropdown,     setShowDropdown]     = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node))
        setShowDropdown(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const handleBuscarArticulo = useCallback(async (term: string) => {
    setTerminoArticulo(term);
    if (!term) { setIdArticulo(null); setResultadosSearch([]); setShowDropdown(false); setLote(""); return; }
    if (term.length < 2) { setShowDropdown(false); return; }
    setBuscandoArticulo(true); setShowDropdown(true);
    try {
      const res = await searchArticulosApi(term);
      setResultadosSearch(Array.isArray(res.data) ? res.data : []);
    } catch { setResultadosSearch([]); }
    finally { setBuscandoArticulo(false); }
  }, []);

  const handleSeleccionarArticulo = (art: SearchArticuloResult) => {
    setIdArticulo(art.id);
    setTerminoArticulo(`[${art.codigo}] ${art.nombre}`);
    setResultadosSearch([]); setShowDropdown(false); setLote("");
  };

  // ── Selectores ────────────────────────────────────────────
  const [bodegas,        setBodegas]        = useState<RefBodegaKardex[]>([]);
  const [lotes,          setLotes]          = useState<RefLoteKardex[]>([]);
  const [loadingBodegas, setLoadingBodegas] = useState(false);
  const [loadingLotes,   setLoadingLotes]   = useState(false);

  useEffect(() => {
    setLoadingBodegas(true);
    api.get("/inventario/traslados/ref/bodegas")
      .then(r => setBodegas(r.data ?? []))
      .catch(() => showToast("error", "Error", "No se pudieron cargar las bodegas"))
      .finally(() => setLoadingBodegas(false));
  }, []);

  useEffect(() => {
    if (!idArticulo || !idBodega) { setLotes([]); setLote(""); return; }
    setLoadingLotes(true);
    GetLotesKardexApi(idArticulo, idBodega)
      .then(data => { setLotes(data ?? []); setLote(""); })
      .catch(() => { setLotes([]); setLote(""); })
      .finally(() => setLoadingLotes(false));
  }, [idArticulo, idBodega]);

  // ── Kardex ────────────────────────────────────────────────
  const [generating, setGenerating] = useState(false);
  const [kardexData, setKardexData] = useState<KardexResponse | null>(null);

  const handleGenerar = async () => {
    if (!idArticulo) return showToast("warning", "Atención", "Selecciona un artículo");
    if (!idBodega)   return showToast("warning", "Atención", "Selecciona una bodega");
    // Lote es OPCIONAL — si no se selecciona se envía vacío y el backend retorna todos
    setGenerating(true);
    try {
      const data = await GetKardexApi({
        id_articulo:  idArticulo,
        id_bodega:    idBodega,
        lote:         lote,        // "" = todos los lotes
        fecha_inicio: fechaInicio,
        fecha_fin:    fechaFin,
      });
      setKardexData(data);
    } catch (err: any) {
      showToast("error", "Error", err.response?.data?.error || "No se pudo generar el Kardex");
    } finally { setGenerating(false); }
  };

  // ── Filas normalizadas y totales (calculados en frontend) ─
  const filasNorm = useMemo(
    () => (kardexData ? kardexData.filas.map(normalizarFila) : []),
    [kardexData],
  );

  // Los totales se calculan desde las filas normalizadas,
  // ignorando la fila 0 (saldo inicial) y los movimientos anulados
  const totales = useMemo(() => {
    let entradas = 0, salidas = 0;
    for (const f of filasNorm) {
      if (f.fila === 0 || f.es_anulado) continue;
      entradas += f.entrada;
      salidas  += f.salida;
    }
    // Saldo final = saldo de la última fila del array
    const saldo = filasNorm.length > 0
      ? filasNorm[filasNorm.length - 1].saldo
      : 0;
    return { entradas, salidas, saldo };
  }, [filasNorm]);

  const inputCls = "w-full h-10 px-3 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:border-blue-400 focus:ring-blue-500/20 transition-colors";
  const labelCls = "block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5";

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
        message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="space-y-6">

        <PageHeader
          title="Kardex de Inventario"
          subtitle="Consulta el historial completo de movimientos por artículo y bodega"
        />

        {/* ── Formulario ── */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-5">
            <TableCellsIcon className="w-4 h-4 text-blue-500" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Parámetros de consulta</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">

            {/* Artículo */}
            <div className="lg:col-span-1" ref={searchRef}>
              <label className={labelCls}>
                Artículo <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="relative flex items-center">
                  <MagnifyingGlassIcon className="absolute left-3 w-4 h-4 text-gray-400 pointer-events-none" />
                  <input type="text" value={terminoArticulo}
                    onChange={e => handleBuscarArticulo(e.target.value)}
                    onFocus={() => { if (resultadosSearch.length > 0) setShowDropdown(true); }}
                    placeholder="Escribe el código o nombre del artículo..."
                    className={`${inputCls} pl-9 pr-8`} autoComplete="off" />
                  {terminoArticulo && (
                    <button type="button" onClick={() => {
                      setTerminoArticulo(""); setIdArticulo(null);
                      setResultadosSearch([]); setShowDropdown(false); setLote("");
                    }} className="absolute right-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <AnimatePresence>
                  {showDropdown && (
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                      className="absolute z-30 top-full mt-1 left-0 right-0 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                      {buscandoArticulo ? (
                        <div className="flex items-center gap-2 px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                          <span className="w-3.5 h-3.5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                          Buscando artículos...
                        </div>
                      ) : resultadosSearch.length === 0 ? (
                        <p className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">Sin resultados para "{terminoArticulo}"</p>
                      ) : (
                        resultadosSearch.map(art => (
                          <button key={art.id} type="button" onClick={() => handleSeleccionarArticulo(art)}
                            className="w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors border-b border-gray-100 dark:border-gray-800 last:border-0">
                            <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded text-xs font-mono flex-shrink-0 mt-0.5">{art.codigo}</span>
                            <span className="text-sm text-gray-800 dark:text-gray-200 flex-1">{art.nombre}</span>
                            <span className="text-xs text-gray-400 flex-shrink-0">{art.unidad_medida}</span>
                          </button>
                        ))
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {idArticulo && (
                  <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                    Artículo seleccionado correctamente
                  </p>
                )}
              </div>
            </div>

            {/* Bodega */}
            <div>
              <label className={labelCls}>Bodega <span className="text-red-500">*</span></label>
              <select value={idBodega ?? ""} onChange={e => { setIdBodega(Number(e.target.value) || null); setLote(""); }}
                className={inputCls} disabled={loadingBodegas}>
                <option value="">{loadingBodegas ? "Cargando bodegas..." : "-- Selecciona una bodega --"}</option>
                {bodegas.map(b => <option key={b.id} value={b.id}>{b.codigo} — {b.nombre}</option>)}
              </select>
            </div>

            {/* Lote — OPCIONAL */}
            <div>
              <label className={labelCls}>
                Lote
                <span className="ml-1.5 text-xs font-normal text-gray-400 dark:text-gray-500">(opcional)</span>
                {loadingLotes && <span className="ml-2 text-xs text-gray-400">Cargando...</span>}
              </label>

              {lotes.length > 0 ? (
                <select value={lote} onChange={e => setLote(e.target.value)}
                  className={inputCls} disabled={loadingLotes}>
                  <option value="">-- Todos los lotes --</option>
                  {lotes.map(l => (
                    <option key={l.lote} value={l.lote}>{l.lote || "Sin lote"}</option>
                  ))}
                </select>
              ) : (
                <input type="text" value={lote} onChange={e => setLote(e.target.value)}
                  placeholder={!idArticulo || !idBodega ? "Selecciona artículo y bodega primero" : "Deja vacío para todos los lotes"}
                  className={inputCls} />
              )}

              {/* Ayuda contextual */}
              {idArticulo && idBodega && lotes.length === 0 && !loadingLotes && (
                <p className="mt-1.5 text-xs text-amber-500 dark:text-amber-400 flex items-center gap-1">
                  <InformationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
                  No hay lotes registrados para esta combinación. Puedes continuar sin lote.
                </p>
              )}
            </div>

            {/* Fecha inicio */}
            <div>
              <label className={labelCls}>Fecha inicio <span className="text-red-500">*</span></label>
              <input type="date" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} className={inputCls} />
            </div>

            {/* Fecha fin */}
            <div>
              <label className={labelCls}>Fecha fin <span className="text-red-500">*</span></label>
              <input type="date" value={fechaFin} onChange={e => setFechaFin(e.target.value)} className={inputCls} />
            </div>

            {/* Botón */}
            <div className="flex items-end">
              <button onClick={handleGenerar} disabled={generating}
                className="w-full h-10 flex items-center justify-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm">
                {generating
                  ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <TableCellsIcon className="w-4 h-4" />
                }
                {generating ? "Generando reporte..." : "Generar Kardex"}
              </button>
            </div>
          </div>
        </Card>

        {/* ── Visualizador inline estilo SSRS ── */}
        <AnimatePresence>
          {kardexData && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <Card className="overflow-hidden shadow-lg">

                {/* ── Barra de herramientas SSRS ── */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-gray-100 dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-800 dark:text-gray-100 truncate">
                      {kardexData.cabecera.nombre_articulo}
                      <span className="ml-2 text-xs font-mono font-normal text-gray-500">[{kardexData.cabecera.codigo_articulo}]</span>
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {kardexData.cabecera.nombre_bodega}
                      {kardexData.cabecera.lote ? <> &nbsp;·&nbsp; Lote: <strong className="text-gray-700 dark:text-gray-300">{kardexData.cabecera.lote}</strong></> : " · Todos los lotes"}
                      &nbsp;·&nbsp; {kardexData.cabecera.fecha_inicio} al {kardexData.cabecera.fecha_fin}
                      &nbsp;·&nbsp; <span className="font-medium text-blue-600 dark:text-blue-400">{filasNorm.length} registros</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                    <button onClick={() => exportarExcelProfesional(kardexData, filasNorm, totales)}
                      className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md border border-green-600 text-green-700 dark:text-green-400 dark:border-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors">
                      <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                      Excel
                    </button>

                    <PDFDownloadLink
                      document={<KardexPDF data={kardexData} totales={totales} />}
                      fileName={`KARDEX_${kardexData.cabecera.codigo_articulo}_${kardexData.cabecera.lote || "TODOS"}.pdf`}
                      className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md border border-red-500 text-red-600 dark:text-red-400 dark:border-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                      {({ loading: l }) => (
                        <>
                          {l ? <span className="w-3 h-3 border-2 border-red-300 border-t-red-600 rounded-full animate-spin" />
                             : <ArrowDownTrayIcon className="w-3.5 h-3.5" />}
                          {l ? "PDF..." : "PDF"}
                        </>
                      )}
                    </PDFDownloadLink>
                  </div>
                </div>

                {/* ── Leyenda de colores ── */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-4 py-2.5 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 mr-1">Tipos:</span>
                  {Object.entries(claseConfig).map(([key, cfg]) => (
                    <span key={key} className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                      <span className={`w-3 h-3 rounded-sm flex-shrink-0 ${cfg.dot}`} />
                      {cfg.label}
                    </span>
                  ))}
                  <span className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                    <span className="w-3 h-3 rounded-sm flex-shrink-0 bg-red-200" />
                    Anulado
                  </span>
                </div>

                {/* ── Tabla ── */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr style={{ backgroundColor: "#1e3a5f" }}>
                        {[
                          { label: "Fecha",              cls: "w-[90px]"  },
                          { label: "Tipo de movimiento", cls: "w-[150px]" },
                          { label: "Documento",          cls: "w-[120px]" },
                          { label: "Referencia",         cls: "w-[120px]" },
                          { label: "Entrada",            cls: "w-[100px] text-right" },
                          { label: "Salida",             cls: "w-[100px] text-right" },
                          { label: "Saldo",              cls: "w-[110px] text-right" },
                          { label: "Costo / Unidad",     cls: "w-[120px] text-right" },
                          { label: "Estado",             cls: ""          },
                        ].map(h => (
                          <th key={h.label} className={`px-3 py-2.5 text-left text-white font-semibold uppercase tracking-wide whitespace-nowrap border-r border-blue-900/40 last:border-0 ${h.cls}`}>
                            {h.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filasNorm.map((f, i) => {
                        const cfg = claseConfig[f.clase] ?? claseDefault;
                        const rowCls = f.es_anulado
                          ? "bg-red-100 dark:bg-red-950/40"
                          : cfg.row;

                        return (
                          <tr key={i}
                            className={`${rowCls} border-b border-gray-200 dark:border-gray-700/40 hover:brightness-[0.97] dark:hover:brightness-110 transition-all`}>

                            {/* Fecha */}
                            <td className="px-3 py-2 whitespace-nowrap font-mono text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700/30">
                              {f.fecha}
                            </td>

                            {/* Tipo */}
                            <td className="px-3 py-2 whitespace-nowrap border-r border-gray-200 dark:border-gray-700/30">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.badge}`}>
                                <span className="text-base leading-none">{cfg.icon}</span>
                                {cfg.label}
                              </span>
                              {f.es_anulado && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded text-xs font-bold bg-red-600 text-white">ANULADO</span>
                              )}
                            </td>

                            {/* Documento */}
                            <td className="px-3 py-2 font-mono text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700/30">
                              {f.documento}
                            </td>

                            {/* Referencia */}
                            <td className="px-3 py-2 text-gray-500 dark:text-gray-400 max-w-[120px] truncate border-r border-gray-200 dark:border-gray-700/30" title={f.referencia}>
                              {f.referencia || "—"}
                            </td>

                            {/* Entrada */}
                            <td className="px-3 py-2 text-right border-r border-gray-200 dark:border-gray-700/30">
                              {f.fila === 0 ? (
                                <span className="text-gray-300 dark:text-gray-600">—</span>
                              ) : f.entrada > 0 ? (
                                <span className="font-bold text-emerald-700 dark:text-emerald-400">{fmt(f.entrada)}</span>
                              ) : ""}
                            </td>

                            {/* Salida */}
                            <td className="px-3 py-2 text-right border-r border-gray-200 dark:border-gray-700/30">
                              {f.fila === 0 ? (
                                <span className="text-gray-300 dark:text-gray-600">—</span>
                              ) : f.salida > 0 ? (
                                <span className="font-bold text-red-600 dark:text-red-400">{fmt(f.salida)}</span>
                              ) : ""}
                            </td>

                            {/* Saldo — siempre visible */}
                            <td className="px-3 py-2 text-right border-r border-gray-200 dark:border-gray-700/30">
                              <span className="font-extrabold text-gray-900 dark:text-white bg-white/70 dark:bg-gray-700/50 px-2 py-0.5 rounded-md text-xs">
                                {fmt(f.saldo)}
                              </span>
                            </td>

                            {/* Costo/U */}
                            <td className="px-3 py-2 text-right text-gray-500 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700/30">
                              {f.costo_unitario > 0 ? fmtCOP(f.costo_unitario) : "—"}
                            </td>

                            {/* Estado */}
                            <td className="px-3 py-2 text-gray-500 dark:text-gray-400">
                              {f.fila === 0 ? "" : f.estado}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* ── Pie de totales ── */}
                <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">

                  {/* Tarjetas de resumen — diseño intuitivo para usuario final */}
                  <div className="grid grid-cols-3 divide-x divide-gray-200 dark:divide-gray-700">

                    {/* Total entradas */}
                    <div className="px-5 py-4 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold text-base">↑</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Total entradas al inventario</p>
                        <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 leading-tight">
                          {fmt(totales.entradas)}
                        </p>
                        <p className="text-xs text-gray-400">{kardexData.cabecera.unidad_medida}</p>
                      </div>
                    </div>

                    {/* Total salidas */}
                    <div className="px-5 py-4 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center flex-shrink-0">
                        <span className="text-red-600 dark:text-red-400 font-bold text-base">↓</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Total salidas del inventario</p>
                        <p className="text-lg font-extrabold text-red-600 dark:text-red-400 leading-tight">
                          {fmt(totales.salidas)}
                        </p>
                        <p className="text-xs text-gray-400">{kardexData.cabecera.unidad_medida}</p>
                      </div>
                    </div>

                    {/* Saldo final */}
                    <div className="px-5 py-4 flex items-center gap-3 bg-[#1e3a5f]/5 dark:bg-[#1e3a5f]/30">
                      <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center flex-shrink-0">
                        <span className="text-blue-600 dark:text-blue-400 font-bold text-base">=</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Existencia actual (saldo final)</p>
                        <p className="text-lg font-extrabold text-[#1e3a5f] dark:text-blue-300 leading-tight">
                          {fmt(totales.saldo)}
                        </p>
                        <p className="text-xs text-gray-400">{kardexData.cabecera.unidad_medida}</p>
                      </div>
                    </div>
                  </div>

                  {/* Línea de meta-info */}
                  <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <p className="text-xs text-gray-400">{filasNorm.length} registros · {kardexData.empresa.razon_social}</p>
                    <p className="text-xs text-gray-400">Los movimientos anulados no afectan los totales</p>
                  </div>
                </div>

              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
};

export default KardexPage;