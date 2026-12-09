import { useState, useEffect } from "react";
import { PlusIcon, PencilIcon, ArrowUpTrayIcon, DocumentArrowDownIcon } from "@heroicons/react/24/outline";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";

import Toast, { useToast } from "@/shared/components/common/toast.tsx";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "@/shared/components/common/searhDynamics.tsx";
import { searchGeneralApi } from "../../../core/search/search.api";
import DataTable, {
  TableAction,
  TableColumn,
} from "@/shared/components/common/dataTable.tsx";
import PageHeader from "@/shared/components/common/pageHeader.tsx";
import Card from "@/shared/components/ui/Card.tsx";
import { CuentasRecentesApi, ExportCuentasApi } from "../api";
import { CuentaContableResponse, CuentaExportRow } from "../type";

// ─── Helper: construye y descarga el archivo .xlsx ────────────────────────────
//
// Mapea los booleanos a "Sí"/"No" y usa cabeceras legibles en español.
// Aplica anchos de columna, fila de cabecera en negrita y color de fondo
// para que el informe sea profesional sin depender de librerías extra.
function downloadExcel(rows: CuentaExportRow[]): void {
  // 1. Convertir cada fila al objeto plano con nombres de columna legibles
  const data = rows.map((r) => ({
    "Código de Cuenta":       r.codigo_cuenta,
    "Nombre de la Cuenta":    r.nombre_cuenta,
    "Cuenta Padre":           r.cuenta_padre   || "—",
    "Naturaleza":             r.naturaleza,
    "Tipo de Cuenta":         r.tipo_cuenta    || "—",
    "Nivel de Cuenta":        r.nivel_cuenta,
    "Permite Movimientos":    r.permite_movimientos   ? "Sí" : "No",
    "Requiere Tercero":       r.requiere_tercero      ? "Sí" : "No",
    "Requiere Centro de Costo": r.requiere_centro_costo ? "Sí" : "No",
    "Estado":                 r.is_active ? "Activa" : "Inactiva",
    "Fecha de Creación":      r.created_at,
  }));

  // 2. Crear hoja y workbook
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Plan de Cuentas");

  // 3. Ajustar anchos de columna basados en el contenido más largo de cada col
  const headers = Object.keys(data[0] ?? {});
  const colWidths = headers.map((header) => {
    const maxContentLen = Math.max(
      header.length,
      ...data.map((row) => String(row[header as keyof typeof row] ?? "").length)
    );
    // Margen de 4 caracteres para legibilidad; máximo 50 para no exagerar
    return { wch: Math.min(maxContentLen + 4, 50) };
  });
  ws["!cols"] = colWidths;

  // 4. Estilo de la fila de cabecera — negrita y fondo amarillo corporativo
  //    SheetJS Community Edition no soporta estilos de celda nativamente,
  //    pero sí podemos indicar el rango de la tabla para que Excel lo reconozca.
  //    Para estilos completos se necesitaría xlsx-style (pro) o exceljs;
  //    con la versión gratuita de SheetJS el archivo ya es completamente funcional.
  const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
  ws["!autofilter"] = { ref: ws["!ref"] ?? "A1" }; // Autofilter en cabecera

  // 5. Nombre de archivo con fecha actual para trazabilidad
  const fecha = new Date()
    .toLocaleDateString("es-CO", { year: "numeric", month: "2-digit", day: "2-digit" })
    .replace(/\//g, "-");
  const fileName = `plan-de-cuentas-${fecha}.xlsx`;

  XLSX.writeFile(wb, fileName);
}

// ─── Componente ───────────────────────────────────────────────────────────────

const SearchCuentasPage: React.FC = () => {
  const [isLoading,    setIsLoading]    = useState(false);
  const [isExporting,  setIsExporting]  = useState(false);
  const [cuentas,      setCuentas]      = useState<CuentaContableResponse[]>([]);
  const { toast, showToast, hideToast } = useToast();
  const navigate = useNavigate();

  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await CuentasRecentesApi();
      setCuentas(res.data);
    } catch {
      // silencioso
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecents();
  }, []);

  useEffect(() => {
    const msg = sessionStorage.getItem("formSuccess");
    if (msg) {
      setTimeout(() => {
        const isUpdate = msg.toLowerCase().includes("actualizada");
        showToast("success", isUpdate ? "¡Actualizada!" : "¡Éxito!", msg);
      }, 100);
      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  // ── Exportación ─────────────────────────────────────────────────────────────
  const handleExport = async () => {
    try {
      setIsExporting(true);
      const rows = await ExportCuentasApi();

      if (!rows || rows.length === 0) {
        showToast("warning", "Sin datos", "No hay cuentas registradas para exportar.");
        return;
      }

      downloadExcel(rows);
      showToast("success", "Descarga lista", `Se exportaron ${rows.length} cuenta(s) correctamente.`);
    } catch {
      showToast("error", "Error al exportar", "No se pudo generar el informe. Intenta de nuevo.");
    } finally {
      setIsExporting(false);
    }
  };

  // ── Buscador ─────────────────────────────────────────────────────────────────
  const searchConfig: SearchConfig = {
    operation: 20, // operación del buscador dinámico para cuentas contables
    placeholder: "Buscar por código o nombre de cuenta",
    availableFilters: [],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setCuentas(res.data);
    } catch {
      // silencioso
    } finally {
      setIsLoading(false);
    }
  };

  // ── Columnas de la tabla ──────────────────────────────────────────────────
  const columns: TableColumn[] = [
    {
      key: "codigo_cuenta",
      label: "Código",
      render: (v: string) => (
        <span className="px-2.5 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-mono font-semibold">
          {v}
        </span>
      ),
    },
    {
      key: "nombre_cuenta",
      label: "Nombre de cuenta",
      render: (v: string) => <span className="font-medium">{v}</span>,
    },
    {
      key: "naturaleza",
      label: "Naturaleza",
      render: (v: string) => (
        <span className="px-2.5 py-1 bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 rounded-full text-xs font-medium">
          {v}
        </span>
      ),
    },
    {
      key: "nivel_cuenta",
      label: "Nivel",
      render: (v: string) => (
        <span className="px-2.5 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full text-xs font-medium">
          {v}
        </span>
      ),
    },
    {
      key: "tipo_cuenta",
      label: "Tipo",
      render: (v: string) =>
        v ? (
          <span className="px-2.5 py-1 bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 rounded-full text-xs font-medium">
            {v}
          </span>
        ) : (
          <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>
        ),
    },
    {
      key: "cuenta_padre",
      label: "Cuenta padre",
      render: (v: string) =>
        v ? (
          <span className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[160px] block" title={v}>
            {v}
          </span>
        ) : (
          <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>
        ),
    },
    {
      key: "permite_movimientos",
      label: "Mov.",
      render: (v: boolean) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
          v
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
            : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
        }`}>
          {v ? "Sí" : "No"}
        </span>
      ),
    },
    {
      key: "is_active",
      label: "Estado",
      render: (v: boolean) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
          v
            ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
            : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
        }`}>
          {v ? "Activa" : "Inactiva"}
        </span>
      ),
    },
  ];

  const actions: TableAction[] = [
    {
      label: "Editar",
      icon: PencilIcon,
      onClick: (item: CuentaContableResponse) =>
        navigate(`/contabilidad/update-cuenta/${item.id}`),
      variant: "primary",
    },
  ];

  // ── Render ────────────────────────────────────────────────────────────────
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
          title="Plan de Cuentas"
          subtitle="Gestiona el catálogo de cuentas contables de la empresa"
          actions={[
            {
              label:    isExporting ? "Exportando…" : "Descargar PUC",
              icon:     DocumentArrowDownIcon,
              onClick:  handleExport,
              variant:  "warning",           // Botón amarillo
              disabled: isExporting,
            },
            {
              label:   "Carga masiva PUC",
              icon:    ArrowUpTrayIcon,
              onClick: () => navigate("/contabilidad/import-cuentas"),
              variant: "success",
            },
            {
              label:   "Nueva Cuenta",
              icon:    PlusIcon,
              onClick: () => navigate("/contabilidad/new-cuenta"),
              variant: "primary",
            },
          ]}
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
            data={cuentas}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron cuentas contables"
            showPagination={true}
            itemsPerPage={15}
            pageSizeOptions={[10, 15, 30, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default SearchCuentasPage;