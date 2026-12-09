import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MagnifyingGlassIcon,
  BoltIcon,
  ArrowDownTrayIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  XCircleIcon,
  GlobeAltIcon,
  PhoneIcon,
  MapPinIcon,
  StarIcon,
  ChatBubbleLeftIcon,
  ArrowPathIcon,
  FunnelIcon,
  ChevronDownIcon,
  MapIcon,
} from "@heroicons/react/24/outline";

import Toast, { useToast }   from "@/shared/components/common/toast";
import DataTable, {
  TableColumn,
  TableAction,
}                             from "@/shared/components/common/dataTable";
import PageHeader             from "@/shared/components/common/pageHeader";
import Card                   from "@/shared/components/ui/Card";

import {
  RunScrapingJobApi,
  GetJobsApi,
  GetLeadsApi,
  ExportLeadsApi,
  RunBatchJobApi,
} from "../api";
import {
  ScrapingJobResponse,
  JobListResponse,
  LeadResponse,
  LeadFilterParams,
} from "../types";

// ─── Clases reutilizables (estándar Prismar) ──────────────────────────────────
const inputCls = [
  "w-full h-9 px-3 text-sm rounded-lg transition-colors",
  "border border-gray-300 dark:border-gray-700",
  "bg-gray-50 dark:bg-gray-800",
  "text-gray-800 dark:text-gray-200",
  "placeholder-gray-400 dark:placeholder-gray-600",
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400",
].join(" ");

const labelCls = "text-xs font-medium text-gray-600 dark:text-gray-400";

type Tab = "buscar" | "leads" | "historial";

interface BatchResult {
  total_combinaciones: number;
  total_encontrados:   number;
  total_guardados:     number;
  total_duplicados:    number;
  total_errores:       number;
}

// ─── Badge estado ─────────────────────────────────────────────────────────────
const EstadoBadge = ({ estado }: { estado: string }) => {
  const map: Record<string, { cls: string; icon: React.ReactNode }> = {
    "003": { cls: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",  icon: <CheckCircleIcon className="w-3 h-3" /> },
    "002": { cls: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",      icon: <ArrowPathIcon className="w-3 h-3 animate-spin" /> },
    "004": { cls: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",          icon: <XCircleIcon className="w-3 h-3" /> },
    "001": { cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",  icon: <ClockIcon className="w-3 h-3" /> },
    // Soporte por nombre (viene del JOIN con ref_estado_job.nombre)
    Completado: { cls: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",  icon: <CheckCircleIcon className="w-3 h-3" /> },
    Ejecutando: { cls: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",      icon: <ArrowPathIcon className="w-3 h-3 animate-spin" /> },
    Fallido:    { cls: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",          icon: <XCircleIcon className="w-3 h-3" /> },
    Pendiente:  { cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",  icon: <ClockIcon className="w-3 h-3" /> },
  };
  const cfg = map[estado] ?? { cls: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400", icon: null };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cfg.cls}`}>
      {cfg.icon}{estado}
    </span>
  );
};

// ─── Componente principal ─────────────────────────────────────────────────────
const ProspeccionPage: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();
  const [tab, setTab] = useState<Tab>("buscar");

  // ── Búsqueda individual ───────────────────────────────────────
  const [keyword,    setKeyword]    = useState("");
  const [ciudad,     setCiudad]     = useState("");
  const [limite,     setLimite]     = useState(20);
  const [ejecutando, setEjecutando] = useState(false);
  const [resultado,  setResultado]  = useState<ScrapingJobResponse | null>(null);

  // ── Batch ─────────────────────────────────────────────────────
  const [barriendo,      setBarriendo]      = useState(false);
  const [resultadoBatch, setResultadoBatch] = useState<BatchResult | null>(null);
  const [limiteBatch,    setLimiteBatch]    = useState(10);

  // ── Leads ─────────────────────────────────────────────────────
  const [leads,         setLeads]         = useState<LeadResponse[]>([]);
  const [cargandoLeads, setCargandoLeads] = useState(false);
  const [exportando,    setExportando]    = useState(false);
  const [filtroJobId,   setFiltroJobId]   = useState<number | "">("");
  const [filtroCiudad,  setFiltroCiudad]  = useState("");
  const [filtrosOpen,   setFiltrosOpen]   = useState(false);

  // ── Historial ─────────────────────────────────────────────────
  const [jobs,         setJobs]         = useState<JobListResponse[]>([]);
  const [cargandoJobs, setCargandoJobs] = useState(false);

  const fetchLeads = async (params?: LeadFilterParams) => {
    setCargandoLeads(true);
    try {
      const res = await GetLeadsApi(params ?? {});
      setLeads(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      showToast("error", "Error", "No se pudieron cargar los leads");
    } finally {
      setCargandoLeads(false);
    }
  };

  const fetchJobs = async () => {
    setCargandoJobs(true);
    try {
      const res = await GetJobsApi();
      setJobs(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      showToast("error", "Error", "No se pudo cargar el historial");
    } finally {
      setCargandoJobs(false);
    }
  };

  useEffect(() => {
    if (tab === "leads")     fetchLeads();
    if (tab === "historial") fetchJobs();
  }, [tab]);

  // ── Búsqueda individual ───────────────────────────────────────
  const handleRun = async () => {
    if (!keyword.trim()) { showToast("error", "Campo requerido", "Ingresa un keyword"); return; }
    if (!ciudad.trim())  { showToast("error", "Campo requerido", "Ingresa una ciudad");  return; }
    setEjecutando(true);
    setResultado(null);
    try {
      const res = await RunScrapingJobApi({ keyword: keyword.trim(), ciudad: ciudad.trim(), limite });
      setResultado(res);
      showToast("success", "¡Completado!", `${res.total_guardados} leads guardados`);
      setTab("leads");
      fetchLeads({ id_job: res.id_job });
      setFiltroJobId(res.id_job);
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.error ?? "Error en scraping");
    } finally {
      setEjecutando(false);
    }
  };

  // ── Barrer Córdoba ────────────────────────────────────────────
  const handleBatch = async () => {
    setBarriendo(true);
    setResultadoBatch(null);
    try {
      const res = await RunBatchJobApi({ limite: limiteBatch });
      setResultadoBatch(res);
      showToast(
        "success",
        "¡Barrido completado!",
        `${res.total_guardados} leads nuevos en ${res.total_combinaciones} combinaciones`,
      );
      setTab("leads");
      fetchLeads();
    } catch (err: any) {
      showToast("error", "Error en barrido", err?.response?.data?.error ?? "Error inesperado");
    } finally {
      setBarriendo(false);
    }
  };

  const handleFiltrar = () => fetchLeads({
    id_job: filtroJobId !== "" ? Number(filtroJobId) : undefined,
    ciudad: filtroCiudad || undefined,
  });

  const handleExportar = async () => {
    setExportando(true);
    try {
      await ExportLeadsApi({
        id_job: filtroJobId !== "" ? Number(filtroJobId) : undefined,
        ciudad: filtroCiudad || undefined,
      });
      showToast("success", "¡Exportado!", "Archivo Excel descargado");
    } catch {
      showToast("error", "Error", "No se pudo generar el Excel");
    } finally {
      setExportando(false);
    }
  };

  // ── Columnas leads ────────────────────────────────────────────
  const leadsColumns: TableColumn[] = [
    { key: "nombre",  label: "Negocio",  render: (v: string) => <span className="font-semibold text-gray-800 dark:text-gray-200">{v}</span> },
    { key: "tipo_negocio", label: "Tipo", render: (v: string) => <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-medium">{v || "—"}</span> },
    { key: "ciudad",  label: "Ciudad",   render: (v: string) => <span className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400"><MapPinIcon className="w-3 h-3" />{v}</span> },
    { key: "telefono", label: "Teléfono", render: (v: string) => <span className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400"><PhoneIcon className="w-3 h-3" />{v || "—"}</span> },
    { key: "sitio_web", label: "Web", render: (v: string) => v
        ? <a href={v} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-blue-500 hover:underline truncate max-w-[140px]"><GlobeAltIcon className="w-3 h-3 flex-shrink-0" />{v.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a>
        : <span className="text-xs text-gray-400">—</span> },
    { key: "rating",  label: "Rating",   render: (v: number) => v ? <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-semibold"><StarIcon className="w-3 h-3" />{v.toFixed(1)}</span> : <span className="text-xs text-gray-400">—</span> },
    { key: "total_reviews", label: "Reseñas", render: (v: number) => <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400"><ChatBubbleLeftIcon className="w-3 h-3" />{v ? v.toLocaleString("es-CO") : "—"}</span> },
  ];

  const leadsActions: TableAction[] = [
    { label: "Maps", icon: GlobeAltIcon, variant: "secondary", onClick: (item: LeadResponse) => { if (item.maps_url) window.open(item.maps_url, "_blank"); } },
  ];

  // ── Columnas historial ────────────────────────────────────────
  const jobsColumns: TableColumn[] = [
    { key: "id",       label: "#",       render: (v: number) => <span className="font-semibold text-gray-500 text-xs">#{v}</span> },
    { key: "keyword",  label: "Keyword", render: (v: string) => <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded font-mono text-xs">{v}</span> },
    { key: "ciudad",   label: "Ciudad",  render: (v: string) => <span className="text-sm text-gray-700 dark:text-gray-300">{v}</span> },
    { key: "estado",   label: "Estado",  render: (v: string) => <EstadoBadge estado={v} /> },
    { key: "total_guardados",  label: "Guardados",  render: (v: number) => <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-xs font-semibold">{v}</span> },
    { key: "total_duplicados", label: "Duplicados", render: (v: number) => <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full text-xs font-semibold">{v}</span> },
    { key: "total_errores",    label: "Errores",    render: (v: number) => <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-xs font-semibold">{v}</span> },
    { key: "created_at", label: "Fecha", render: (v: string) => <span className="text-xs text-gray-500 dark:text-gray-400">{v ? new Date(v).toLocaleString("es-CO") : "—"}</span> },
  ];

  const jobsActions: TableAction[] = [
    { label: "Ver leads", icon: MagnifyingGlassIcon, variant: "primary", onClick: (item: JobListResponse) => { setFiltroJobId(item.id); setTab("leads"); fetchLeads({ id_job: item.id }); } },
  ];

  const tabs = [
    { id: "buscar"    as Tab, label: "Nueva búsqueda", icon: <BoltIcon className="w-4 h-4" /> },
    { id: "leads"     as Tab, label: `Leads${leads.length > 0 ? ` (${leads.length})` : ""}`, icon: <MagnifyingGlassIcon className="w-4 h-4" /> },
    { id: "historial" as Tab, label: "Historial",      icon: <ClockIcon className="w-4 h-4" /> },
  ];

  const ocupado = ejecutando || barriendo;

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title} message={toast.message} onClose={hideToast} position="top-right" duration={6000} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="space-y-6">

        <PageHeader title="Prospección de Negocios" subtitle="Busca y captura leads desde Google Maps automáticamente" />

        <Card className="p-0 overflow-hidden">

          {/* Tabs */}
          <div className="flex border-b border-gray-200 dark:border-gray-700">
            {tabs.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={["flex items-center gap-2 px-5 py-3.5 text-sm font-medium transition-colors border-b-2",
                  tab === t.id
                    ? "border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/10"
                    : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/40",
                ].join(" ")}>
                {t.icon}{t.label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">

            {/* ══ TAB BUSCAR ══════════════════════════════════════════ */}
            {tab === "buscar" && (
              <motion.div key="buscar" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="p-6 space-y-8">

                {/* ── Sección: Barrer Córdoba ────────────────────────── */}
                <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-900/10 p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <MapIcon className="w-5 h-5 text-indigo-500" />
                    <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">Barrer todo Córdoba</p>
                    <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-full text-xs">Automático</span>
                  </div>
                  <p className="text-xs text-indigo-600 dark:text-indigo-400">
                    Busca los principales sectores comerciales en los 22 municipios de Córdoba automáticamente.
                    Sin configurar nada.
                  </p>

                  <div className="flex items-end gap-4">
                    <div className="space-y-1">
                      <label className={labelCls}>Límite por combinación</label>
                      <select value={limiteBatch} onChange={(e) => setLimiteBatch(Number(e.target.value))} disabled={ocupado} className={inputCls + " w-36"}>
                        {[5, 10, 20, 30].map((n) => (
                          <option key={n} value={n}>{n} por búsqueda</option>
                        ))}
                      </select>
                    </div>

                    <motion.button whileTap={{ scale: 0.97 }} onClick={handleBatch} disabled={ocupado}
                      className="h-9 px-6 flex items-center gap-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm">
                      {barriendo
                        ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Barriendo Córdoba...</>
                        : <><MapIcon className="w-4 h-4" />Barrer Córdoba</>}
                    </motion.button>
                  </div>

                  {/* Resultado batch */}
                  <AnimatePresence>
                    {resultadoBatch && (
                      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="grid grid-cols-4 border border-indigo-200 dark:border-indigo-800 rounded-xl overflow-hidden divide-x divide-indigo-200 dark:divide-indigo-800">
                        {[
                          { label: "Combinaciones", value: resultadoBatch.total_combinaciones, cls: "text-indigo-700 dark:text-indigo-300" },
                          { label: "Guardados",     value: resultadoBatch.total_guardados,     cls: "text-green-700 dark:text-green-300"  },
                          { label: "Duplicados",    value: resultadoBatch.total_duplicados,    cls: "text-amber-700 dark:text-amber-300"  },
                          { label: "Errores",       value: resultadoBatch.total_errores,       cls: "text-red-700 dark:text-red-300"      },
                        ].map((c) => (
                          <div key={c.label} className="flex flex-col items-center py-3 bg-white dark:bg-gray-900">
                            <span className={`text-xl font-bold ${c.cls}`}>{c.value}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{c.label}</span>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Divisor */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 border-t border-gray-200 dark:border-gray-700" />
                  <span className="text-xs text-gray-400 dark:text-gray-600 font-medium">o búsqueda específica</span>
                  <div className="flex-1 border-t border-gray-200 dark:border-gray-700" />
                </div>

                {/* ── Sección: búsqueda individual ──────────────────── */}
                <div className="max-w-2xl space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className={labelCls}>Keyword <span className="text-red-400">*</span></label>
                      <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleRun()}
                        placeholder="ferretería, droguería..." className={inputCls} disabled={ocupado} />
                    </div>
                    <div className="space-y-1">
                      <label className={labelCls}>Ciudad <span className="text-red-400">*</span></label>
                      <input type="text" value={ciudad} onChange={(e) => setCiudad(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleRun()}
                        placeholder="Montería, Cereté..." className={inputCls} disabled={ocupado} />
                    </div>
                  </div>

                  <div className="flex items-end gap-4">
                    <div className="space-y-1">
                      <label className={labelCls}>Límite</label>
                      <select value={limite} onChange={(e) => setLimite(Number(e.target.value))} disabled={ocupado} className={inputCls + " w-36"}>
                        {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} leads</option>)}
                      </select>
                    </div>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={handleRun} disabled={ocupado || !keyword.trim() || !ciudad.trim()}
                      className="h-9 px-6 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm">
                      {ejecutando
                        ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Ejecutando...</>
                        : <><BoltIcon className="w-4 h-4" />Buscar</>}
                    </motion.button>
                  </div>

                  <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl">
                    <ExclamationCircleIcon className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 dark:text-amber-400">No cierres ni recargues la página hasta que finalice.</p>
                  </div>

                  {/* Resultado individual */}
                  <AnimatePresence>
                    {resultado && (
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                        <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Job #{resultado.id_job} · {resultado.keyword} en {resultado.ciudad}
                          </p>
                          <EstadoBadge estado={resultado.estado} />
                        </div>
                        <div className="grid grid-cols-4 divide-x divide-gray-200 dark:divide-gray-700">
                          {[
                            { label: "Encontrados", value: resultado.total_encontrados, cls: "text-gray-700 dark:text-gray-300" },
                            { label: "Guardados",   value: resultado.total_guardados,   cls: "text-green-700 dark:text-green-300" },
                            { label: "Duplicados",  value: resultado.total_duplicados,  cls: "text-amber-700 dark:text-amber-300" },
                            { label: "Errores",     value: resultado.total_errores,     cls: "text-red-700 dark:text-red-300" },
                          ].map((c) => (
                            <div key={c.label} className="flex flex-col items-center py-4">
                              <span className={`text-2xl font-bold ${c.cls}`}>{c.value}</span>
                              <span className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{c.label}</span>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

              </motion.div>
            )}

            {/* ══ TAB LEADS ═══════════════════════════════════════════ */}
            {tab === "leads" && (
              <motion.div key="leads" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button onClick={() => setFiltrosOpen((p) => !p)}
                    className="flex items-center gap-2 h-9 px-4 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    <FunnelIcon className="w-4 h-4" />Filtros
                    <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform ${filtrosOpen ? "rotate-180" : ""}`} />
                  </button>
                  <div className="flex items-center gap-2">
                    <motion.button whileTap={{ scale: 0.97 }} onClick={() => fetchLeads({ id_job: filtroJobId !== "" ? Number(filtroJobId) : undefined, ciudad: filtroCiudad || undefined })} disabled={cargandoLeads}
                      className="h-9 px-4 flex items-center gap-1.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50">
                      <ArrowPathIcon className={`w-4 h-4 ${cargandoLeads ? "animate-spin" : ""}`} />Recargar
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.97 }} onClick={handleExportar} disabled={exportando || leads.length === 0}
                      className="h-9 px-4 flex items-center gap-1.5 text-sm font-semibold rounded-lg bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm">
                      {exportando ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <ArrowDownTrayIcon className="w-4 h-4" />}
                      {exportando ? "Exportando..." : "Exportar Excel"}
                    </motion.button>
                  </div>
                </div>

                <AnimatePresence>
                  {filtrosOpen && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 bg-gray-50 dark:bg-gray-800/30 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1">
                          <label className={labelCls}>Job ID</label>
                          <input type="number" value={filtroJobId} onChange={(e) => setFiltroJobId(e.target.value ? Number(e.target.value) : "")} placeholder="Filtrar por job..." className={inputCls} />
                        </div>
                        <div className="space-y-1">
                          <label className={labelCls}>Ciudad</label>
                          <input type="text" value={filtroCiudad} onChange={(e) => setFiltroCiudad(e.target.value)} placeholder="Filtrar por ciudad..." className={inputCls} />
                        </div>
                        <div className="flex items-end">
                          <motion.button whileTap={{ scale: 0.97 }} onClick={handleFiltrar}
                            className="h-9 px-5 w-full flex items-center justify-center gap-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors">
                            <FunnelIcon className="w-3.5 h-3.5" />Aplicar
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <DataTable columns={leadsColumns} data={leads} actions={leadsActions} isLoading={cargandoLeads}
                  emptyMessage="No hay leads. Ejecuta una búsqueda o el barrido de Córdoba." showPagination itemsPerPage={20} pageSizeOptions={[10, 20, 50, 100]} />
              </motion.div>
            )}

            {/* ══ TAB HISTORIAL ═══════════════════════════════════════ */}
            {tab === "historial" && (
              <motion.div key="historial" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Historial de ejecuciones de scraping</p>
                  <motion.button whileTap={{ scale: 0.97 }} onClick={fetchJobs} disabled={cargandoJobs}
                    className="h-9 px-4 flex items-center gap-1.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50">
                    <ArrowPathIcon className={`w-4 h-4 ${cargandoJobs ? "animate-spin" : ""}`} />Recargar
                  </motion.button>
                </div>
                <DataTable columns={jobsColumns} data={jobs} actions={jobsActions} isLoading={cargandoJobs}
                  emptyMessage="No hay jobs registrados aún" showPagination itemsPerPage={10} pageSizeOptions={[5, 10, 20]} />
              </motion.div>
            )}

          </AnimatePresence>
        </Card>
      </motion.div>
    </>
  );
};

export default ProspeccionPage;