import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  ArrowDownTrayIcon,
  TableCellsIcon,
} from "@heroicons/react/24/outline";
import {
  Document, Page, Text, View, StyleSheet,
  PDFDownloadLink, Image,
} from "@react-pdf/renderer";
import { exportarExcelAsistencia } from "./exportHistorial";

import PageHeader          from "@/shared/components/common/pageHeader";
import Card                from "@/shared/components/ui/Card";
import Toast, { useToast } from "@/shared/components/common/toast";
import { searchGeneralApi } from "../../../../core/search/search.api";
import { GetKardexAsistenciaApi } from "../api";
import {
  HistorialAsistenciaResponse,
  HistorialAsistenciaFila,
  EstadoAsistencia,
  EmpleadoSearchResulHistorial,
} from "../types";

// ─────────────────────────────────────────────────────────────
// CONFIGURACIÓN VISUAL POR ESTADO
// ─────────────────────────────────────────────────────────────
interface EstadoCfg {
  row:   string;
  badge: string;
  label: string;
  dot:   string;
  pdfBg: string;
  icon:  string;
}

const estadoConfig: Record<EstadoAsistencia, EstadoCfg> = {
  PUNTUAL:    {
    row:   "bg-emerald-50 dark:bg-emerald-950/30",
    badge: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300",
    label: "Puntual", dot: "bg-emerald-500", pdfBg: "#d1fae5", icon: "✓",
  },
  TOLERANCIA: {
    row:   "bg-amber-50 dark:bg-amber-950/30",
    badge: "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300",
    label: "Tolerancia", dot: "bg-amber-500", pdfBg: "#fef3c7", icon: "~",
  },
  TARDE: {
    row:   "bg-red-50 dark:bg-red-950/30",
    badge: "bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300",
    label: "Tarde", dot: "bg-red-500", pdfBg: "#fee2e2", icon: "✕",
  },
  SIN_HORARIO: {
    row:   "bg-slate-100 dark:bg-slate-800/50",
    badge: "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300",
    label: "Sin horario", dot: "bg-slate-400", pdfBg: "#f1f5f9", icon: "—",
  },
};
const estadoDefault = estadoConfig.SIN_HORARIO;

// ─────────────────────────────────────────────────────────────
// NORMALIZACIÓN DE FILA
// ─────────────────────────────────────────────────────────────
interface FilaNorm {
  fila_orden:         number;
  fecha:              string;
  hora:               string;
  dia_semana:         string;
  tipo_marcacion:     string;
  punto_marcacion:    string;
  estado:             EstadoAsistencia;
  horario_asignado:   string;
  hora_programada:    string;
  minutos_diferencia: number;
}

const normalizarFila = (f: HistorialAsistenciaFila): FilaNorm => ({
  fila_orden:         f.fila_orden         ?? 0,
  fecha:              f.fecha              ?? "",
  hora:               f.hora               ?? "",
  dia_semana:         f.dia_semana         ?? "",
  tipo_marcacion:     f.tipo_marcacion     ?? "",
  punto_marcacion:    f.punto_marcacion    ?? "",
  estado:             f.estado             ?? "SIN_HORARIO",
  horario_asignado:   f.horario_asignado   ?? "",
  hora_programada:    f.hora_programada    ?? "",
  minutos_diferencia: Number(f.minutos_diferencia ?? 0),
});

// ─────────────────────────────────────────────────────────────
// PDF
// ─────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  page:       { padding: 28, fontSize: 7.5, fontFamily: "Helvetica", color: "#1a1a1a" },
  header:     { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, borderBottomWidth: 2, borderBottomColor: "#1e3a5f", paddingBottom: 8 },
  hLeft:      { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  logo:       { width: 46, height: 46, objectFit: "contain" },
  title:      { fontSize: 15, fontFamily: "Helvetica-Bold", color: "#1e3a5f" },
  subtitle:   { fontSize: 8, fontFamily: "Helvetica-Bold", color: "#1e3a5f", marginTop: 2 },
  hRight:     { alignItems: "flex-end", minWidth: 170 },
  empName:    { fontSize: 8.5, fontFamily: "Helvetica-Bold", textAlign: "right", color: "#1a1a2e" },
  empInfo:    { fontSize: 7, textAlign: "right", color: "#555", marginTop: 1 },
  ficha:      { flexDirection: "row", gap: 8, marginBottom: 8 },
  fichaCard:  { flex: 1, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 3, padding: 6 },
  fichaTitle: { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#6b7280", textTransform: "uppercase", marginBottom: 3, letterSpacing: 0.5 },
  fichaRow:   { flexDirection: "row", marginBottom: 2 },
  fichaLabel: { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#374151", width: 80, flexShrink: 0 },
  fichaValue: { fontSize: 7, color: "#1f2937", flex: 1 },
  th:         { flexDirection: "row", backgroundColor: "#1e3a5f", paddingVertical: 4, paddingHorizontal: 3, marginTop: 6 },
  thTxt:      { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#fff", textTransform: "uppercase" },
  tr:         { flexDirection: "row", paddingVertical: 3.5, paddingHorizontal: 3, borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  td:         { fontSize: 7 },
  cFecha:     { width: "9%"  },
  cHora:      { width: "7%"  },
  cDia:       { width: "9%"  },
  cTipo:      { width: "15%" },
  cPunto:     { width: "18%" },
  cEstado:    { width: "10%", textAlign: "center" },
  cHorario:   { width: "16%" },
  cHoraProg:  { width: "8%", textAlign: "center" },
  cDif:       { width: "8%", textAlign: "center" },
  totBox:     { flexDirection: "row", justifyContent: "flex-end", marginTop: 10, gap: 6 },
  totCard:    { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 3, overflow: "hidden", width: 90 },
  totRow:     { paddingVertical: 3, paddingHorizontal: 6, alignItems: "center" },
  tLbl:       { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#6b7280", textTransform: "uppercase" },
  tVal:       { fontSize: 11, fontFamily: "Helvetica-Bold", textAlign: "center" },
  footer:     { position: "absolute", bottom: 18, left: 28, right: 28, flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#e5e7eb", paddingTop: 3 },
  footerTxt:  { fontSize: 6.5, color: "#9ca3af" },
});

const PDF_COLORS: Record<EstadoAsistencia, string> = {
  PUNTUAL:    "#d1fae5",
  TOLERANCIA: "#fef3c7",
  TARDE:      "#fee2e2",
  SIN_HORARIO:"#f1f5f9",
};

const KardexAsistenciaPDF = ({
  data,
  totales,
}: {
  data: HistorialAsistenciaResponse;
  totales: { puntuales: number; tolerancia: number; tardes: number; total: number };
}) => {
  const { empresa, cabecera, filas } = data;
  const filasNorm = filas.map(normalizarFila);

  return (
    <Document title={`ASISTENCIA_${cabecera.nombre_empleado}`}>
      <Page size="A4" orientation="landscape" style={S.page}>

        <View style={S.header}>
          <View style={S.hLeft}>
            {empresa.logo_url ? <Image src={empresa.logo_url} style={S.logo} /> : null}
            <View>
              <Text style={S.title}>KARDEX DE ASISTENCIA</Text>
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
            <Text style={S.fichaTitle}>Empleado</Text>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>NOMBRE:</Text><Text style={S.fichaValue}>{cabecera.nombre_empleado}</Text></View>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>DOCUMENTO:</Text><Text style={S.fichaValue}>{cabecera.numero_documento}</Text></View>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>CARGO:</Text><Text style={S.fichaValue}>{cabecera.cargo || "—"}</Text></View>
          </View>
          <View style={[S.fichaCard, { flex: 1 }]}>
            <Text style={S.fichaTitle}>Período</Text>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>DESDE:</Text><Text style={S.fichaValue}>{cabecera.fecha_inicio}</Text></View>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>HASTA:</Text><Text style={S.fichaValue}>{cabecera.fecha_fin}</Text></View>
            <View style={S.fichaRow}><Text style={S.fichaLabel}>REGISTROS:</Text><Text style={S.fichaValue}>{cabecera.total_registros}</Text></View>
          </View>
        </View>

        <View style={S.th}>
          <Text style={[S.thTxt, S.cFecha]}>FECHA</Text>
          <Text style={[S.thTxt, S.cHora]}>HORA</Text>
          <Text style={[S.thTxt, S.cDia]}>DÍA</Text>
          <Text style={[S.thTxt, S.cTipo]}>TIPO MARCACIÓN</Text>
          <Text style={[S.thTxt, S.cPunto]}>PUNTO</Text>
          <Text style={[S.thTxt, S.cEstado]}>ESTADO</Text>
          <Text style={[S.thTxt, S.cHorario]}>HORARIO ASIGNADO</Text>
          <Text style={[S.thTxt, S.cHoraProg]}>H. PROG.</Text>
          <Text style={[S.thTxt, S.cDif]}>DIF.</Text>
        </View>

        {filasNorm.map((f, i) => (
          <View key={i} style={[S.tr, { backgroundColor: PDF_COLORS[f.estado] ?? "#f1f5f9" }]}>
            <Text style={[S.td, S.cFecha]}>{f.fecha}</Text>
            <Text style={[S.td, S.cHora]}>{f.hora}</Text>
            <Text style={[S.td, S.cDia]}>{f.dia_semana}</Text>
            <Text style={[S.td, S.cTipo]}>{f.tipo_marcacion}</Text>
            <Text style={[S.td, S.cPunto]}>{f.punto_marcacion}</Text>
            <Text style={[S.td, S.cEstado]}>{f.estado}</Text>
            <Text style={[S.td, S.cHorario]}>{f.horario_asignado}</Text>
            <Text style={[S.td, S.cHoraProg]}>{f.hora_programada}</Text>
            <Text style={[S.td, S.cDif]}>
              {f.minutos_diferencia > 0 ? `+${f.minutos_diferencia}m` : f.minutos_diferencia < 0 ? `${f.minutos_diferencia}m` : "—"}
            </Text>
          </View>
        ))}

        <View style={S.totBox}>
          {[
            { label: "Puntuales",  val: totales.puntuales,  bg: "#d1fae5", color: "#155724" },
            { label: "Tolerancia", val: totales.tolerancia, bg: "#fef3c7", color: "#78350f" },
            { label: "Tardes",     val: totales.tardes,     bg: "#fee2e2", color: "#7f1d1d" },
            { label: "Total",      val: totales.total,      bg: "#1e3a5f", color: "#ffffff" },
          ].map(t => (
            <View key={t.label} style={[S.totCard, { backgroundColor: t.bg }]}>
              <View style={S.totRow}>
                <Text style={[S.tLbl, { color: t.color }]}>{t.label}</Text>
                <Text style={[S.tVal, { color: t.color }]}>{t.val}</Text>
              </View>
            </View>
          ))}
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
// PÁGINA PRINCIPAL
// ─────────────────────────────────────────────────────────────
const KardexAsistenciaPage: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();

  // ── Formulario ────────────────────────────────────────────
  const [idTercero,   setIdTercero]   = useState<number | null>(null);
  const [fechaInicio, setFechaInicio] = useState(() => {
    const d = new Date(); d.setDate(1);
    return d.toISOString().split("T")[0];
  });
  const [fechaFin, setFechaFin] = useState(
    () => new Date().toISOString().split("T")[0],
  );

  // ── Búsqueda empleado (misma lógica que búsqueda artículo) ─
  const [terminoEmpleado,  setTerminoEmpleado]  = useState("");
  const [resultadosSearch, setResultadosSearch] = useState<EmpleadoSearchResulHistorial[]>([]);
  const [buscandoEmpleado, setBuscandoEmpleado] = useState(false);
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

  const normalizeResults = (raw: any): EmpleadoSearchResulHistorial[] => {
    if (!raw) return [];
    if (Array.isArray(raw.data)) return raw.data;
    if (Array.isArray(raw))      return raw;
    for (const key of ["results", "items", "records", "list"]) {
      if (Array.isArray(raw[key])) return raw[key];
    }
    return [];
  };

  const handleBuscarEmpleado = useCallback(async (term: string) => {
    setTerminoEmpleado(term);
    if (!term) { setIdTercero(null); setResultadosSearch([]); setShowDropdown(false); return; }
    if (term.length < 2) { setShowDropdown(false); return; }
    setBuscandoEmpleado(true); setShowDropdown(true);
    try {
      const res = await searchGeneralApi({ filters: {}, nombre_codigo: term, operacion: 5 });
      setResultadosSearch(normalizeResults(res));
    } catch { setResultadosSearch([]); }
    finally { setBuscandoEmpleado(false); }
  }, []);

  const handleSeleccionarEmpleado = (emp: EmpleadoSearchResulHistorial) => {
    const id = emp.id_tercero ?? (emp as any).id;
    setIdTercero(id);
    setTerminoEmpleado(`[${emp.numero_documento}] ${emp.nombre}`);
    setResultadosSearch([]); setShowDropdown(false);
  };

  // ── Kardex ────────────────────────────────────────────────
  const [generating,   setGenerating]   = useState(false);
  const [kardexData,   setKardexData]   = useState<HistorialAsistenciaResponse | null>(null);

  const handleGenerar = async () => {
    if (!idTercero) return showToast("warning", "Atención", "Selecciona un empleado");
    setGenerating(true);
    try {
      const data = await GetKardexAsistenciaApi({
        id_tercero:   idTercero,
        fecha_inicio: fechaInicio,
        fecha_fin:    fechaFin,
      });
      setKardexData(data);
    } catch (err: any) {
      showToast("error", "Error", err.response?.data?.error || "No se pudo generar el reporte");
    } finally { setGenerating(false); }
  };

  // ── Filas normalizadas y totales ──────────────────────────
  const filasNorm = useMemo(
    () => (kardexData ? kardexData.filas.map(normalizarFila) : []),
    [kardexData],
  );

  const totales = useMemo(() => {
    let puntuales = 0, tolerancia = 0, tardes = 0, sinHorario = 0;
    for (const f of filasNorm) {
      if (f.estado === "PUNTUAL")     puntuales++;
      else if (f.estado === "TOLERANCIA") tolerancia++;
      else if (f.estado === "TARDE")  tardes++;
      else                            sinHorario++;
    }
    return { puntuales, tolerancia, tardes, sinHorario, total: filasNorm.length };
  }, [filasNorm]);

  const inputCls = "w-full h-10 px-3 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:border-blue-400 focus:ring-blue-500/20 transition-colors";
  const labelCls = "block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5";

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
        message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }} className="space-y-6">

        <PageHeader
          title="Kardex de Asistencia"
          subtitle="Consulta el historial completo de marcaciones y estados por empleado"
        />

        {/* ── Formulario ── */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-5">
            <TableCellsIcon className="w-4 h-4 text-blue-500" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Parámetros de consulta</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

            {/* Empleado */}
            <div className="lg:col-span-2" ref={searchRef}>
              <label className={labelCls}>
                Empleado <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="relative flex items-center">
                  <MagnifyingGlassIcon className="absolute left-3 w-4 h-4 text-gray-400 pointer-events-none" />
                  <input type="text" value={terminoEmpleado}
                    onChange={e => handleBuscarEmpleado(e.target.value)}
                    onFocus={() => { if (resultadosSearch.length > 0) setShowDropdown(true); }}
                    placeholder="Escribe el nombre o número de documento..."
                    className={`${inputCls} pl-9 pr-8`} autoComplete="off" />
                  {terminoEmpleado && (
                    <button type="button" onClick={() => {
                      setTerminoEmpleado(""); setIdTercero(null);
                      setResultadosSearch([]); setShowDropdown(false);
                    }} className="absolute right-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <AnimatePresence>
                  {showDropdown && (
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="absolute z-30 top-full mt-1 left-0 right-0 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl overflow-hidden max-h-60 overflow-y-auto">
                      {buscandoEmpleado ? (
                        <div className="flex items-center gap-2 px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                          <span className="w-3.5 h-3.5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                          Buscando empleados...
                        </div>
                      ) : resultadosSearch.length === 0 ? (
                        <p className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                          Sin resultados para "{terminoEmpleado}"
                        </p>
                      ) : (
                        resultadosSearch.map((emp, i) => (
                          <button key={i} type="button"
                            onClick={() => handleSeleccionarEmpleado(emp)}
                            className="w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors border-b border-gray-100 dark:border-gray-800 last:border-0">
                            <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded text-xs font-mono flex-shrink-0 mt-0.5">
                              {emp.numero_documento}
                            </span>
                            <span className="text-sm text-gray-800 dark:text-gray-200 flex-1">{emp.nombre}</span>
                            {emp.cargo && (
                              <span className="text-xs text-gray-400 flex-shrink-0">{emp.cargo}</span>
                            )}
                          </button>
                        ))
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {idTercero && (
                  <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                    Empleado seleccionado correctamente
                  </p>
                )}
              </div>
            </div>

            {/* Fecha inicio */}
            <div>
              <label className={labelCls}>Fecha inicio <span className="text-red-500">*</span></label>
              <input type="date" value={fechaInicio}
                onChange={e => setFechaInicio(e.target.value)} className={inputCls} />
            </div>

            {/* Fecha fin */}
            <div>
              <label className={labelCls}>Fecha fin <span className="text-red-500">*</span></label>
              <input type="date" value={fechaFin}
                onChange={e => setFechaFin(e.target.value)} className={inputCls} />
            </div>

            {/* Botón */}
            <div className="flex items-end lg:col-span-4">
              <button onClick={handleGenerar} disabled={generating}
                className="h-10 px-6 flex items-center justify-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm">
                {generating
                  ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <TableCellsIcon className="w-4 h-4" />}
                {generating ? "Generando reporte..." : "Generar Reporte"}
              </button>
            </div>
          </div>
        </Card>

        {/* ── Visualizador ── */}
        <AnimatePresence>
          {kardexData && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <Card className="overflow-hidden shadow-lg">

                {/* ── Barra de herramientas SSRS ── */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-gray-100 dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-800 dark:text-gray-100 truncate">
                      {kardexData.cabecera.nombre_empleado}
                      <span className="ml-2 text-xs font-mono font-normal text-gray-500">
                        [{kardexData.cabecera.numero_documento}]
                      </span>
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {kardexData.cabecera.cargo || "Sin cargo"}
                      &nbsp;·&nbsp; {kardexData.cabecera.fecha_inicio} al {kardexData.cabecera.fecha_fin}
                      &nbsp;·&nbsp; <span className="font-medium text-blue-600 dark:text-blue-400">{filasNorm.length} registros</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                    <button
                      onClick={() => exportarExcelAsistencia(kardexData, filasNorm, totales)}
                      className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md border border-green-600 text-green-700 dark:text-green-400 dark:border-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors">
                      <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                      Excel
                    </button>

                    <PDFDownloadLink
                      document={<KardexAsistenciaPDF data={kardexData} totales={totales} />}
                      fileName={`ASISTENCIA_${kardexData.cabecera.nombre_empleado.replace(/\s+/g, "_")}_${kardexData.cabecera.fecha_inicio}.pdf`}
                      className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md border border-red-500 text-red-600 dark:text-red-400 dark:border-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                      {({ loading: l }) => (
                        <>
                          {l
                            ? <span className="w-3 h-3 border-2 border-red-300 border-t-red-600 rounded-full animate-spin" />
                            : <ArrowDownTrayIcon className="w-3.5 h-3.5" />}
                          {l ? "PDF..." : "PDF"}
                        </>
                      )}
                    </PDFDownloadLink>
                  </div>
                </div>

                {/* ── Leyenda de colores ── */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-4 py-2.5 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 mr-1">Estados:</span>
                  {(Object.entries(estadoConfig) as [EstadoAsistencia, EstadoCfg][]).map(([key, cfg]) => (
                    <span key={key} className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                      <span className={`w-3 h-3 rounded-sm flex-shrink-0 ${cfg.dot}`} />
                      {cfg.label}
                    </span>
                  ))}
                </div>

                {/* ── Tabla ── */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr style={{ backgroundColor: "#1e3a5f" }}>
                        {[
                          { label: "Fecha",            cls: "w-[90px]"  },
                          { label: "Hora",             cls: "w-[80px]"  },
                          { label: "Día",              cls: "w-[90px]"  },
                          { label: "Tipo marcación",   cls: "w-[140px]" },
                          { label: "Punto",            cls: "w-[160px]" },
                          { label: "Estado",           cls: "w-[110px] text-center" },
                          { label: "Horario asignado", cls: "w-[150px]" },
                          { label: "H. programada",    cls: "w-[110px] text-center" },
                          { label: "Diferencia",       cls: "text-center" },
                        ].map(h => (
                          <th key={h.label}
                            className={`px-3 py-2.5 text-left text-white font-semibold uppercase tracking-wide whitespace-nowrap border-r border-blue-900/40 last:border-0 ${h.cls}`}>
                            {h.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filasNorm.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="px-4 py-12 text-center text-gray-400 dark:text-gray-600 text-sm">
                            No se encontraron registros para el período seleccionado
                          </td>
                        </tr>
                      ) : (
                        filasNorm.map((f, i) => {
                          const cfg = estadoConfig[f.estado] ?? estadoDefault;
                          const difLabel = f.minutos_diferencia > 0
                            ? `+${f.minutos_diferencia} min`
                            : f.minutos_diferencia < 0
                            ? `${f.minutos_diferencia} min`
                            : "—";

                          return (
                            <tr key={i}
                              className={`${cfg.row} border-b border-gray-200 dark:border-gray-700/40 hover:brightness-[0.97] dark:hover:brightness-110 transition-all`}>

                              {/* Fecha */}
                              <td className="px-3 py-2 whitespace-nowrap font-mono text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700/30">
                                {f.fecha}
                              </td>

                              {/* Hora */}
                              <td className="px-3 py-2 whitespace-nowrap font-mono text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700/30">
                                {f.hora}
                              </td>

                              {/* Día */}
                              <td className="px-3 py-2 text-gray-500 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700/30">
                                {f.dia_semana}
                              </td>

                              {/* Tipo marcación */}
                              <td className="px-3 py-2 text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700/30">
                                {f.tipo_marcacion}
                              </td>

                              {/* Punto */}
                              <td className="px-3 py-2 text-gray-500 dark:text-gray-400 max-w-[150px] truncate border-r border-gray-200 dark:border-gray-700/30"
                                title={f.punto_marcacion}>
                                {f.punto_marcacion || "—"}
                              </td>

                              {/* Estado */}
                              <td className="px-3 py-2 text-center border-r border-gray-200 dark:border-gray-700/30">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.badge}`}>
                                  <span className="text-base leading-none">{cfg.icon}</span>
                                  {cfg.label}
                                </span>
                              </td>

                              {/* Horario asignado */}
                              <td className="px-3 py-2 text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700/30">
                                {f.horario_asignado || "—"}
                              </td>

                              {/* Hora programada */}
                              <td className="px-3 py-2 text-center font-mono text-gray-500 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700/30">
                                {f.hora_programada || "—"}
                              </td>

                              {/* Diferencia */}
                              <td className="px-3 py-2 text-center">
                                <span className={`text-xs font-semibold ${
                                  f.minutos_diferencia > 0
                                    ? "text-red-600 dark:text-red-400"
                                    : f.minutos_diferencia < 0
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-gray-400"
                                }`}>
                                  {difLabel}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* ── Pie de totales ── */}
                <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
                  <div className="grid grid-cols-4 divide-x divide-gray-200 dark:divide-gray-700">

                    <div className="px-5 py-4 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold text-base">✓</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Puntuales</p>
                        <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 leading-tight">
                          {totales.puntuales}
                        </p>
                        <p className="text-xs text-gray-400">registros</p>
                      </div>
                    </div>

                    <div className="px-5 py-4 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center flex-shrink-0">
                        <span className="text-amber-600 dark:text-amber-400 font-bold text-base">~</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Con tolerancia</p>
                        <p className="text-lg font-extrabold text-amber-600 dark:text-amber-400 leading-tight">
                          {totales.tolerancia}
                        </p>
                        <p className="text-xs text-gray-400">registros</p>
                      </div>
                    </div>

                    <div className="px-5 py-4 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center flex-shrink-0">
                        <span className="text-red-600 dark:text-red-400 font-bold text-base">✕</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Tardes</p>
                        <p className="text-lg font-extrabold text-red-600 dark:text-red-400 leading-tight">
                          {totales.tardes}
                        </p>
                        <p className="text-xs text-gray-400">registros</p>
                      </div>
                    </div>

                    <div className="px-5 py-4 flex items-center gap-3 bg-[#1e3a5f]/5 dark:bg-[#1e3a5f]/30">
                      <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center flex-shrink-0">
                        <span className="text-blue-600 dark:text-blue-400 font-bold text-base">=</span>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Total registros</p>
                        <p className="text-lg font-extrabold text-[#1e3a5f] dark:text-blue-300 leading-tight">
                          {totales.total}
                        </p>
                        <p className="text-xs text-gray-400">marcaciones</p>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <p className="text-xs text-gray-400">{filasNorm.length} registros · {kardexData.empresa.razon_social}</p>
                    <p className="text-xs text-gray-400">Los estados son calculados por el sistema — no se modifican en frontend</p>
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

export default KardexAsistenciaPage;