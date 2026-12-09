import { useEffect, useState } from "react";
import { PlusIcon, NoSymbolIcon, PrinterIcon } from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "../../../../shared/components/common/searhDynamics";
import { searchGeneralApi } from "../../../core/search/search.api";
import DataTable, {
  TableAction,
  TableColumn,
} from "../../../../shared/components/common/dataTable";
import PageHeader   from "../../../../shared/components/common/pageHeader";
import Card         from "../../../../shared/components/ui/Card";
import { EntradasRecentApi, AnularEntradaApi } from "./api";
import { EntradaListResponse } from "./type";
import { EntradaReporteModal } from "../reportes/entradaReporte";

const SearchEntradasPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [entradas, setEntradas] = useState<EntradaListResponse[]>([]);
  const { toast, showToast, hideToast } = useToast();
  const navigate = useNavigate();

  // ── Anulación ─────────────────────────────────────────────────
  const [anulando,        setAnulando]        = useState(false);
  const [entradaAnular,   setEntradaAnular]   = useState<EntradaListResponse | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState("");
  const [errorAnulacion,  setErrorAnulacion]  = useState("");
  const [idReporte,       setIdReporte]       = useState<number | null>(null);

  const handleConfirmarAnulacion = async () => {
    if (!motivoAnulacion.trim())
      return setErrorAnulacion("Debes indicar el motivo de anulación");

    setAnulando(true);
    try {
      await AnularEntradaApi(entradaAnular!.id, motivoAnulacion);
      showToast(
        "success",
        "¡Anulado!",
        `Entrada ${entradaAnular?.prefijo}-${entradaAnular?.consecutivo} anulada exitosamente`,
      );
      setEntradaAnular(null);
      setMotivoAnulacion("");
      fetchRecents();
    } catch (error: any) {
      setErrorAnulacion(
        error.response?.data?.error || "Error al anular la entrada",
      );
    } finally {
      setAnulando(false);
    }
  };

  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await EntradasRecentApi();
      setEntradas(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchRecents(); }, []);

  useEffect(() => {
    const msg = sessionStorage.getItem("formSuccess");
    if (msg) {
      setTimeout(() => showToast("success", "¡Éxito!", msg), 100);
      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  const searchConfig: SearchConfig = {
    operation: 13,
    placeholder: "Buscar por consecutivo, proveedor o referencia",
    availableFilters: [],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setEntradas(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(value);

  const columns: TableColumn[] = [
    {
      key: "consecutivo",
      label: "Consecutivo",
      render: (value: number, row: EntradaListResponse) => (
        <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs font-mono font-semibold">
          {row.prefijo}-{value}
        </span>
      ),
    },
    {
      key: "fecha_movimiento",
      label: "Fecha",
      render: (value: string) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">{value}</span>
      ),
    },
    {
      key: "bodega",
      label: "Bodega",
      render: (value: string) => (
        <span className="font-medium">{value}</span>
      ),
    },
    {
      key: "proveedor",
      label: "Proveedor",
      render: (value: string) => (
        <span className="text-sm">{value || "—"}</span>
      ),
    },
    {
      key: "referencia_externa",
      label: "Doc. Soporte",
      render: (value: string) => (
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {value || "—"}
        </span>
      ),
    },
    {
      key: "valor_total",
      label: "Valor Total",
      render: (value: number) => (
        <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-xs font-semibold">
          {formatCurrency(value)}
        </span>
      ),
    },
    {
      key: "estado",
      label: "Estado",
      render: (value: string) => {
        const estadoConfig: Record<string, string> = {
          "ejecutado": "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
          "Ejecutado": "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
          "Anulado":   "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
          "anulado":   "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
          "Pendiente": "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300",
          "Borrador":  "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400",
          "Aprobado":  "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
        };
        const cls = estadoConfig[value] ?? "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400";
        return (
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${cls}`}>
            {value}
          </span>
        );
      },
    },
  ];

  const actions: TableAction[] = [
    {
      label: "Anular",
      icon: NoSymbolIcon,
      onClick: (item: EntradaListResponse) => {
        setEntradaAnular(item);
        setMotivoAnulacion("");
        setErrorAnulacion("");
      },
      variant: "danger",
    },
    {
      label: "Imprimir",
      icon: PrinterIcon,
      onClick: (item: EntradaListResponse) => setIdReporte(item.id),
      variant: "secondary",
    },
  ];

  return (
    <>
      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={5000}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        <PageHeader
          title="Entradas de Mercancía"
          subtitle="Registra y consulta las entradas al inventario"
          action={{
            label: "Nueva Entrada",
            icon: PlusIcon,
            onClick: () => navigate("/inventario/new-entrada"),
            variant: "primary",
          }}
        />

        <Card className="p-6">
          <UnifiedSearch
            config={searchConfig}
            onSearch={handleSearch}
            loading={isLoading}
          />
        </Card>

        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={entradas}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron entradas"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>

      {/* ── Modal de reporte / impresión ── */}
      <EntradaReporteModal
        idMovimiento={idReporte}
        onClose={() => setIdReporte(null)}
      />

      {/* ── Modal de anulación ── */}
      <AnimatePresence>
        {entradaAnular && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-red-50 dark:bg-red-900/20">
                <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center flex-shrink-0">
                  <NoSymbolIcon className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                    Anular Entrada
                  </p>
                  <p className="text-xs text-red-500 dark:text-red-400">
                    {entradaAnular.prefijo}-{entradaAnular.consecutivo} — {entradaAnular.fecha_movimiento}
                  </p>
                </div>
              </div>

              {/* Body */}
              <div className="px-6 py-5 space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Esta acción revertirá el stock y los movimientos contables asociados.{" "}
                  <strong className="text-gray-800 dark:text-gray-200">No se puede deshacer.</strong>
                </p>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    Motivo de anulación *
                  </label>
                  <textarea
                    rows={3}
                    value={motivoAnulacion}
                    onChange={e => { setMotivoAnulacion(e.target.value); setErrorAnulacion(""); }}
                    placeholder="Describe el motivo de la anulación..."
                    className={[
                      "w-full px-3 py-2 text-sm rounded-lg border resize-none transition-colors",
                      "bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200",
                      "placeholder-gray-400 dark:placeholder-gray-600",
                      "focus:outline-none focus:ring-2",
                      errorAnulacion
                        ? "border-red-400 focus:ring-red-400/20"
                        : "border-gray-300 dark:border-gray-700 focus:border-blue-400 focus:ring-blue-500/20",
                    ].join(" ")}
                  />
                  {errorAnulacion && (
                    <p className="text-xs text-red-500 dark:text-red-400">{errorAnulacion}</p>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
                <button
                  onClick={() => { setEntradaAnular(null); setMotivoAnulacion(""); setErrorAnulacion(""); }}
                  className="h-9 px-4 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmarAnulacion}
                  disabled={anulando}
                  className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                >
                  {anulando
                    ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    : <NoSymbolIcon className="w-4 h-4" />
                  }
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

export default SearchEntradasPage;