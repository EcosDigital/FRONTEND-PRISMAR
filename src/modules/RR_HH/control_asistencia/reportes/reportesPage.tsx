import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowDownTrayIcon,
  TableCellsIcon,
  DocumentChartBarIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import {
  Document, Page, Text, View, StyleSheet, PDFDownloadLink,
} from "@react-pdf/renderer";

import PageHeader          from "@/shared/components/common/pageHeader";
import Card                from "@/shared/components/ui/Card";
import Toast, { useToast } from "@/shared/components/common/toast";
import { GetReporteGenericoApi, DescargarReporteGenericoApi } from "./api";
import { exportarExcelReporteDiario } from "./exportExcel.ts";
import { REPORTES_DISPONIBLES, getReporteById } from "./reportes.config.ts";
import {
  AccionReporte,
  EstadoReporte,
  ReporteDiarioResponse,
} from "./types";

// ─────────────────────────────────────────────────────────────
// CONFIGURACIÓN VISUAL POR ESTADO (idéntica al historial)
// ─────────────────────────────────────────────────────────────
interface EstadoCfg { row: string; badge: string; label: string; dot: string; pdfBg: string; icon: string; }

const estadoConfig: Record<EstadoReporte, EstadoCfg> = {
  PUNTUAL:    { row: "bg-emerald-50 dark:bg-emerald-950/30",  badge: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300",  label: "Puntual",    dot: "bg-emerald-500", pdfBg: "#d1fae5", icon: "✓" },
  TOLERANCIA: { row: "bg-amber-50   dark:bg-amber-950/30",   badge: "bg-amber-100   dark:bg-amber-900/50   text-amber-800   dark:text-amber-300",   label: "Tolerancia", dot: "bg-amber-500",   pdfBg: "#fef3c7", icon: "~" },
  TARDE:      { row: "bg-red-50     dark:bg-red-950/30",     badge: "bg-red-100     dark:bg-red-900/50     text-red-800     dark:text-red-300",     label: "Tarde",      dot: "bg-red-500",     pdfBg: "#fee2e2", icon: "✕" },
  AUSENTE:    { row: "bg-slate-100  dark:bg-slate-800/50",   badge: "bg-slate-200   dark:bg-slate-700      text-slate-700   dark:text-slate-300",   label: "Ausente",    dot: "bg-slate-400",   pdfBg: "#f1f5f9", icon: "—" },
};
const estadoDefault = estadoConfig.AUSENTE;

// ─────────────────────────────────────────────────────────────
// PDF — reporte diario
// ─────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  page:      { padding: 28, fontSize: 7.5, fontFamily: "Helvetica", color: "#1a1a1a" },
  header:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10, borderBottomWidth: 2, borderBottomColor: "#1e3a5f", paddingBottom: 8 },
  title:     { fontSize: 14, fontFamily: "Helvetica-Bold", color: "#1e3a5f" },
  subtitle:  { fontSize: 8,  fontFamily: "Helvetica-Bold", color: "#1e3a5f", marginTop: 2 },
  th:        { flexDirection: "row", backgroundColor: "#1e3a5f", paddingVertical: 4, paddingHorizontal: 3, marginTop: 8 },
  thTxt:     { fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#fff", textTransform: "uppercase" },
  tr:        { flexDirection: "row", paddingVertical: 3.5, paddingHorizontal: 3, borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  td:        { fontSize: 7 },
  cNombre:   { width: "25%" },
  cDoc:      { width: "12%", textAlign: "center" },
  cEntrada:  { width: "10%", textAlign: "center" },
  cSalida:   { width: "10%", textAlign: "center" },
  cEstado:   { width: "11%", textAlign: "center" },
  cHorario:  { width: "20%" },
  cProg:     { width: "12%", textAlign: "center" },
  footer:    { position: "absolute", bottom: 18, left: 28, right: 28, flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#e5e7eb", paddingTop: 3 },
  footerTxt: { fontSize: 6.5, color: "#9ca3af" },
});

const PDF_COLORS: Record<EstadoReporte, string> = {
  PUNTUAL: "#d1fae5", TOLERANCIA: "#fef3c7", TARDE: "#fee2e2", AUSENTE: "#f1f5f9",
};

const ReporteDiarioPDF = ({ data }: { data: ReporteDiarioResponse }) => (
  <Document title="INFORME_DIARIO_ASISTENCIA">
    <Page size="A4" orientation="landscape" style={S.page}>
      <View style={S.header}>
        <View>
          <Text style={S.title}>INFORME DIARIO DE ASISTENCIA</Text>
          <Text style={S.subtitle}>{data.fecha_inicio} — {data.fecha_fin} · {data.total_registros} registros</Text>
        </View>
      </View>

      <View style={S.th}>
        <Text style={[S.thTxt, S.cNombre]}>EMPLEADO</Text>
        <Text style={[S.thTxt, S.cDoc]}>DOCUMENTO</Text>
        <Text style={[S.thTxt, S.cEntrada]}>H. ENTRADA</Text>
        <Text style={[S.thTxt, S.cSalida]}>H. SALIDA</Text>
        <Text style={[S.thTxt, S.cEstado]}>ESTADO</Text>
        <Text style={[S.thTxt, S.cHorario]}>HORARIO ASIGNADO</Text>
        <Text style={[S.thTxt, S.cProg]}>H. PROGRAMADA</Text>
      </View>

      {data.filas.map((f, i) => (
        <View key={i} style={[S.tr, { backgroundColor: PDF_COLORS[f.estado] ?? "#f1f5f9" }]}>
          <Text style={[S.td, S.cNombre]}>{f.nombre_empleado}</Text>
          <Text style={[S.td, S.cDoc]}>{f.numero_documento}</Text>
          <Text style={[S.td, S.cEntrada]}>{f.hora_entrada || "—"}</Text>
          <Text style={[S.td, S.cSalida]}>{f.hora_salida  || "—"}</Text>
          <Text style={[S.td, S.cEstado]}>{f.estado}</Text>
          <Text style={[S.td, S.cHorario]}>{f.horario_asignado || "—"}</Text>
          <Text style={[S.td, S.cProg]}>{f.hora_programada || "—"}</Text>
        </View>
      ))}

      <View style={S.footer} fixed>
        <Text style={S.footerTxt}>Informe Diario de Asistencia</Text>
        <Text style={S.footerTxt} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
      </View>
    </Page>
  </Document>
);

// ─────────────────────────────────────────────────────────────
// PÁGINA PRINCIPAL
// ─────────────────────────────────────────────────────────────
const ReportesPage: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();

  // ── Selección de reporte ──────────────────────────────────
  const [reporteId,   setReporteId]   = useState<number>(REPORTES_DISPONIBLES[0].id);
  const reporteDef = useMemo(() => getReporteById(reporteId), [reporteId]);

  // ── Parámetros ────────────────────────────────────────────
  const [fechaInicio, setFechaInicio] = useState(() => {
    const d = new Date(); d.setDate(1);
    return d.toISOString().split("T")[0];
  });
  const [fechaFin, setFechaFin] = useState(
    () => new Date().toISOString().split("T")[0],
  );

  // ── Acción ────────────────────────────────────────────────
  const [accion, setAccion] = useState<AccionReporte>("previsualizar");

  // ── Estado de ejecución ───────────────────────────────────
  const [generating,   setGenerating]   = useState(false);
  const [reporteData,  setReporteData]  = useState<ReporteDiarioResponse | null>(null);

  // ── Validación ────────────────────────────────────────────
  const validar = (): boolean => {
    if (!fechaInicio) { showToast("warning", "Atención", "La fecha de inicio es obligatoria"); return false; }
    if (!fechaFin)    { showToast("warning", "Atención", "La fecha fin es obligatoria");       return false; }
    if (fechaInicio > fechaFin) { showToast("warning", "Atención", "La fecha de inicio no puede ser mayor a la fecha fin"); return false; }
    return true;
  };

  // ── Generar reporte ───────────────────────────────────────
  const handleGenerar = async () => {
    if (!validar() || !reporteDef) return;
    setGenerating(true);
    setReporteData(null);

    try {
      if (accion === "previsualizar") {
        const data = await GetReporteGenericoApi(reporteDef.endpoint, { fecha_inicio: fechaInicio, fecha_fin: fechaFin });
        setReporteData(data);

      } else {
        // Descarga directa — misma lógica que el kardex de inventario
        const blob = await DescargarReporteGenericoApi(reporteDef.endpoint, { fecha_inicio: fechaInicio, fecha_fin: fechaFin });
        const url  = window.URL.createObjectURL(blob);
        const a    = document.createElement("a");
        a.href     = url;
        a.download = `INFORME_${String(reporteId)}_${fechaInicio}_${fechaFin}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        showToast("success", "Descarga iniciada", "El archivo Excel se está descargando");
      }
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.error || "No se pudo generar el reporte");
    } finally {
      setGenerating(false);
    }
  };

  // ── Totales calculados desde las filas ────────────────────
  const totales = useMemo(() => {
    if (!reporteData) return { PUNTUAL: 0, TOLERANCIA: 0, TARDE: 0, AUSENTE: 0, total: 0 };
    const acc = { PUNTUAL: 0, TOLERANCIA: 0, TARDE: 0, AUSENTE: 0, total: 0 };
    for (const f of reporteData.filas) {
      if (acc[f.estado] !== undefined) acc[f.estado]++;
      acc.total++;
    }
    return acc;
  }, [reporteData]);

  const inputCls = "w-full h-10 px-3 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:border-blue-400 focus:ring-blue-500/20 transition-colors";
  const labelCls = "block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5";
  const radioCls = "w-4 h-4 text-blue-600 border-gray-300 dark:border-gray-600 focus:ring-blue-500/20";

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
        message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }} className="space-y-6">

        <PageHeader
          title="Informes de Asistencia"
          subtitle="Genera y descarga reportes consolidados del módulo de control de asistencia"
        />

        {/* ── Formulario ── */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-5">
            <DocumentChartBarIcon className="w-4 h-4 text-blue-500" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Parámetros del informe</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

            {/* Selector de reporte */}
            <div className="lg:col-span-2">
              <label className={labelCls}>
                Tipo de informe <span className="text-red-500">*</span>
              </label>
              <select
                value={reporteId}
                onChange={e => { setReporteId(Number(e.target.value)); setReporteData(null); }}
                className={inputCls}
              >
                {REPORTES_DISPONIBLES.map(r => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
              {reporteDef && (
                <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">
                  {reporteDef.descripcion}
                </p>
              )}
            </div>

            {/* Fecha inicio */}
            <div>
              <label className={labelCls}>Fecha inicio <span className="text-red-500">*</span></label>
              <input type="date" value={fechaInicio}
                onChange={e => { setFechaInicio(e.target.value); setReporteData(null); }}
                className={inputCls} />
            </div>

            {/* Fecha fin */}
            <div>
              <label className={labelCls}>Fecha fin <span className="text-red-500">*</span></label>
              <input type="date" value={fechaFin}
                onChange={e => { setFechaFin(e.target.value); setReporteData(null); }}
                className={inputCls} />
            </div>

            {/* Acción — radio buttons */}
            <div className="lg:col-span-2">
              <label className={labelCls}>Acción <span className="text-red-500">*</span></label>
              <div className="flex items-center gap-6 h-10">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="accion" value="previsualizar"
                    checked={accion === "previsualizar"}
                    onChange={() => setAccion("previsualizar")}
                    className={radioCls} />
                  <span className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                    <EyeIcon className="w-4 h-4 text-gray-400" />
                    Previsualizar
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="accion" value="descargar"
                    checked={accion === "descargar"}
                    onChange={() => setAccion("descargar")}
                    className={radioCls} />
                  <span className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                    <ArrowDownTrayIcon className="w-4 h-4 text-gray-400" />
                    Descargar Excel
                  </span>
                </label>
              </div>
            </div>

            {/* Botón generar */}
            <div className="flex items-end lg:col-span-2">
              <button onClick={handleGenerar} disabled={generating}
                className="w-full h-10 flex items-center justify-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm">
                {generating
                  ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : accion === "previsualizar"
                  ? <TableCellsIcon className="w-4 h-4" />
                  : <ArrowDownTrayIcon className="w-4 h-4" />}
                {generating
                  ? "Generando..."
                  : accion === "previsualizar"
                  ? "Generar reporte"
                  : "Descargar Excel"}
              </button>
            </div>
          </div>
        </Card>

        {/* ── Tabla de resultados — solo en modo previsualizar ── */}
        <AnimatePresence>
          {reporteData && accion === "previsualizar" && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <Card className="overflow-hidden shadow-lg">

                {/* ── Barra SSRS ── */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-gray-100 dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-800 dark:text-gray-100">
                      {reporteDef?.label}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {reporteData.fecha_inicio} al {reporteData.fecha_fin}
                      &nbsp;·&nbsp;
                      <span className="font-medium text-blue-600 dark:text-blue-400">
                        {reporteData.total_registros} registros
                      </span>
                    </p>
                  </div>

                  {/* Botones de exportación — reutilizan lógica del kardex */}
                  <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                    <button
                      onClick={() => exportarExcelReporteDiario(
                        reporteData,
                        { fechaInicio: fechaInicio, fechaFin: fechaFin },
                        "Empresa",
                      )}
                      className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md border border-green-600 text-green-700 dark:text-green-400 dark:border-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors">
                      <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                      Excel
                    </button>

                    <PDFDownloadLink
                      document={<ReporteDiarioPDF data={reporteData} />}
                      fileName={`INFORME_DIARIO_${fechaInicio}_${fechaFin}.pdf`}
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

                {/* ── Leyenda ── */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-4 py-2.5 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 mr-1">Estados:</span>
                  {(Object.entries(estadoConfig) as [EstadoReporte, EstadoCfg][]).map(([key, cfg]) => (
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
                          { label: "Empleado",         cls: "w-[200px]" },
                          { label: "Documento",         cls: "w-[110px]" },
                          { label: "Hora entrada",      cls: "w-[100px] text-center" },
                          { label: "Hora salida",       cls: "w-[100px] text-center" },
                          { label: "Estado",            cls: "w-[110px] text-center" },
                          { label: "Horario asignado",  cls: "w-[160px]" },
                          { label: "H. programada",     cls: "w-[110px] text-center" },
                          { label: "Observaciones",     cls: "" },
                        ].map(h => (
                          <th key={h.label}
                            className={`px-3 py-2.5 text-left text-white font-semibold uppercase tracking-wide whitespace-nowrap border-r border-blue-900/40 last:border-0 ${h.cls}`}>
                            {h.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {reporteData.filas.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-4 py-12 text-center text-gray-400 dark:text-gray-600 text-sm">
                            No se encontraron registros para el período seleccionado
                          </td>
                        </tr>
                      ) : (
                        reporteData.filas.map((f, i) => {
                          const cfg = estadoConfig[f.estado] ?? estadoDefault;
                          return (
                            <tr key={i}
                              className={`${cfg.row} border-b border-gray-200 dark:border-gray-700/40 hover:brightness-[0.97] dark:hover:brightness-110 transition-all`}>
                              <td className="px-3 py-2 font-medium text-gray-800 dark:text-gray-200 border-r border-gray-200 dark:border-gray-700/30">
                                {f.nombre_empleado}
                              </td>
                              <td className="px-3 py-2 font-mono text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700/30">
                                {f.numero_documento}
                              </td>
                              <td className="px-3 py-2 text-center font-mono text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700/30">
                                {f.hora_entrada || "—"}
                              </td>
                              <td className="px-3 py-2 text-center font-mono text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-700/30">
                                {f.hora_salida || "—"}
                              </td>
                              <td className="px-3 py-2 text-center border-r border-gray-200 dark:border-gray-700/30">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.badge}`}>
                                  <span className="text-base leading-none">{cfg.icon}</span>
                                  {cfg.label}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-gray-600 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700/30">
                                {f.horario_asignado || "—"}
                              </td>
                              <td className="px-3 py-2 text-center font-mono text-gray-500 dark:text-gray-400 border-r border-gray-200 dark:border-gray-700/30">
                                {f.hora_programada || "—"}
                              </td>
                              <td className="px-3 py-2 text-gray-400 dark:text-gray-500 max-w-[140px] truncate"
                                title={f.observaciones}>
                                {f.observaciones || "—"}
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
                    {([
                      { key: "PUNTUAL",    icon: "✓", label: "Puntuales",    color: "text-emerald-700 dark:text-emerald-400", ring: "bg-emerald-100 dark:bg-emerald-900/40" },
                      { key: "TOLERANCIA", icon: "~", label: "Con tolerancia",color: "text-amber-600   dark:text-amber-400",   ring: "bg-amber-100   dark:bg-amber-900/40"   },
                      { key: "TARDE",      icon: "✕", label: "Tardes",        color: "text-red-600    dark:text-red-400",     ring: "bg-red-100     dark:bg-red-900/40"     },
                      { key: "AUSENTE",    icon: "—", label: "Ausentes",      color: "text-slate-600  dark:text-slate-400",   ring: "bg-slate-100   dark:bg-slate-800/50"   },
                    ] as const).map(t => (
                      <div key={t.key} className="px-5 py-4 flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full ${t.ring} flex items-center justify-center flex-shrink-0`}>
                          <span className={`${t.color} font-bold text-base`}>{t.icon}</span>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{t.label}</p>
                          <p className={`text-lg font-extrabold leading-tight ${t.color}`}>
                            {totales[t.key as EstadoReporte]}
                          </p>
                          <p className="text-xs text-gray-400">empleados</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <p className="text-xs text-gray-400">{reporteData.total_registros} registros en el período</p>
                    <p className="text-xs text-gray-400">Los estados son calculados por el sistema</p>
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

export default ReportesPage;