import { useEffect, useState } from "react";
import { PlusIcon, NoSymbolIcon, PrinterIcon } from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import UnifiedSearch, { SearchConfig, SearchPayload } from "../../../../shared/components/common/searhDynamics";
import { searchGeneralApi } from "../../../core/search/search.api";
import DataTable, { TableAction, TableColumn } from "../../../../shared/components/common/dataTable";
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card       from "../../../../shared/components/ui/Card";
import { BajasRecentApi, AnularBajaApi } from "./api";
import { BajaListResponse } from "./type";
import { BajaReporteModal } from "../reportes/bajaReporte";

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 }).format(v);

const SearchBajasPage: React.FC = () => {
  const [isLoading,      setIsLoading]      = useState(false);
  const [bajas,          setBajas]          = useState<BajaListResponse[]>([]);
  const [anulando,       setAnulando]       = useState(false);
  const [bajaAnular,     setBajaAnular]     = useState<BajaListResponse | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState("");
  const [errorAnulacion,  setErrorAnulacion]  = useState("");
  const [idReporte,       setIdReporte]       = useState<number | null>(null);

  const { toast, showToast, hideToast } = useToast();
  const navigate = useNavigate();

  const fetchRecents = async () => {
    try { setIsLoading(true); const res = await BajasRecentApi(); setBajas(res.data); }
    catch { throw new Error(); } finally { setIsLoading(false); }
  };

  useEffect(() => { fetchRecents(); }, []);
  useEffect(() => {
    const msg = sessionStorage.getItem("formSuccess");
    if (msg) { setTimeout(() => showToast("success", "¡Éxito!", msg), 100); sessionStorage.removeItem("formSuccess"); }
  }, [showToast]);

  const handleConfirmarAnulacion = async () => {
    if (!motivoAnulacion.trim()) return setErrorAnulacion("Debes indicar el motivo");
    setAnulando(true);
    try {
      await AnularBajaApi(bajaAnular!.id, motivoAnulacion);
      showToast("success", "¡Anulado!", `Baja ${bajaAnular?.prefijo}-${bajaAnular?.consecutivo} anulada`);
      setBajaAnular(null); setMotivoAnulacion(""); fetchRecents();
    } catch (error: any) {
      setErrorAnulacion(error.response?.data?.error || "Error al anular");
    } finally { setAnulando(false); }
  };

  const searchConfig: SearchConfig = {
    operation: 15,
    placeholder: "Buscar por consecutivo o bodega",
    availableFilters: [],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try { setIsLoading(true); const res = await searchGeneralApi(payload); setBajas(res.data); }
    catch { throw new Error(); } finally { setIsLoading(false); }
  };

  const columns: TableColumn[] = [
    {
      key: "consecutivo", label: "Consecutivo",
      render: (value: number, row: BajaListResponse) => (
        <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs font-mono font-semibold">
          {row.prefijo}-{value}
        </span>
      ),
    },
    { key: "fecha_movimiento", label: "Fecha", render: (v: string) => <span className="text-sm text-gray-600 dark:text-gray-400">{v}</span> },
    { key: "bodega", label: "Bodega", render: (v: string) => <span className="font-medium text-gray-800 dark:text-gray-200">{v}</span> },
    { key: "referencia_externa", label: "Doc. Soporte", render: (v: string) => <span className="text-xs text-gray-500 dark:text-gray-400">{v || "—"}</span> },
    {
      key: "total_costo", label: "Costo Total",
      render: (v: number) => (
        <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-xs font-semibold">
          {formatCOP(v)}
        </span>
      ),
    },
    {
      key: "estado", label: "Estado",
      render: (value: string) => {
        const cfg: Record<string, string> = {
          ejecutado: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
          Ejecutado: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
          Anulado:   "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
          anulado:   "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
          Pendiente: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300",
        };
        const cls = cfg[value] ?? "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400";
        return <span className={`px-3 py-1 rounded-full text-xs font-medium ${cls}`}>{value}</span>;
      },
    },
  ];

  const actions: TableAction[] = [
    {
      label: "Anular", icon: NoSymbolIcon,
      onClick: (item: BajaListResponse) => { setBajaAnular(item); setMotivoAnulacion(""); setErrorAnulacion(""); },
      variant: "danger",
    },
    {
      label: "Imprimir", icon: PrinterIcon,
      onClick: (item: BajaListResponse) => setIdReporte(item.id),
      variant: "secondary",
    },
  ];

  const inputCls = [
    "w-full px-3 py-2 text-sm rounded-lg border resize-none transition-colors",
    "bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200",
    "placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:ring-2",
  ].join(" ");

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title} message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="space-y-6">
        <PageHeader
          title="Bajas de Inventario"
          subtitle="Registra y consulta las bajas del inventario"
          action={{ label: "Nueva Baja", icon: PlusIcon, onClick: () => navigate("/inventario/new-baja"), variant: "primary" }}
        />
        <Card className="p-6">
          <UnifiedSearch config={searchConfig} onSearch={handleSearch} loading={isLoading} />
        </Card>
        <Card className="overflow-hidden">
          <DataTable columns={columns} data={bajas} actions={actions} isLoading={isLoading}
            emptyMessage="No se encontraron bajas" showPagination itemsPerPage={10} pageSizeOptions={[5, 10, 20, 50]} />
        </Card>
      </motion.div>

      {/* Modal reporte */}
      <BajaReporteModal idMovimiento={idReporte} onClose={() => setIdReporte(null)} />

      {/* Modal anulación */}
      <AnimatePresence>
        {bajaAnular && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-red-50 dark:bg-red-900/20">
                <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center flex-shrink-0">
                  <NoSymbolIcon className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-red-700 dark:text-red-300">Anular Baja</p>
                  <p className="text-xs text-red-500 dark:text-red-400">{bajaAnular.prefijo}-{bajaAnular.consecutivo} — {bajaAnular.bodega}</p>
                </div>
              </div>
              <div className="px-6 py-5 space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Esta acción revertirá el stock a la bodega de origen.{" "}
                  <strong className="text-gray-800 dark:text-gray-200">No se puede deshacer.</strong>
                </p>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">Motivo de anulación *</label>
                  <textarea rows={3} value={motivoAnulacion}
                    onChange={e => { setMotivoAnulacion(e.target.value); setErrorAnulacion(""); }}
                    placeholder="Describe el motivo..."
                    className={[inputCls, errorAnulacion ? "border-red-400 focus:ring-red-400/20" : "border-gray-300 dark:border-gray-700 focus:border-blue-400 focus:ring-blue-500/20"].join(" ")} />
                  {errorAnulacion && <p className="text-xs text-red-500 dark:text-red-400">{errorAnulacion}</p>}
                </div>
              </div>
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
                <button onClick={() => { setBajaAnular(null); setMotivoAnulacion(""); setErrorAnulacion(""); }}
                  className="h-9 px-4 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                  Cancelar
                </button>
                <button onClick={handleConfirmarAnulacion} disabled={anulando}
                  className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors">
                  {anulando ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <NoSymbolIcon className="w-4 h-4" />}
                  {anulando ? "Anulando..." : "Confirmar Anulación"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default SearchBajasPage;