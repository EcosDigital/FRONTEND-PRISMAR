import { useEffect, useState } from "react";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import Toast, { useToast } from "@/shared/components/common/toast.tsx";
import DataTable, { TableAction, TableColumn } from "@/shared/components/common/dataTable.tsx";
import PageHeader from "@/shared/components/common/pageHeader.tsx";
import Card from "@/shared/components/ui/Card.tsx";
import { OrdenesRecentesApi } from "../api";
import { OrdenCompraResponse, ESTADO_BADGE, ESTADO_LABEL, EstadoOrden } from "../type";

const fmt = (n: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 }).format(n);

const FILTROS: { label: string; value: string }[] = [
  { label: "Todas",      value: "" },
  { label: "Pendientes", value: "PENDIENTE_AUTORIZACION" },
  { label: "Autorizadas",value: "AUTORIZADO" },
  { label: "Aplicadas",  value: "APLICADO" },
  { label: "Anuladas",   value: "ANULADO" },
];

const SearchOrdenesPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [ordenes, setOrdenes]     = useState<OrdenCompraResponse[]>([]);
  const [filtro, setFiltro]       = useState("");
  const { toast, showToast, hideToast } = useToast();
  const navigate = useNavigate();

  const fetchOrdenes = async (estado: string) => {
    try {
      setIsLoading(true);
      const res = await OrdenesRecentesApi(estado || undefined);
      setOrdenes(res.data ?? []);
    } catch {
      showToast("error", "Error", "No se pudieron cargar las órdenes de compra.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchOrdenes(filtro); }, [filtro]);

  useEffect(() => {
    const msg = sessionStorage.getItem("formSuccess");
    if (msg) {
      setTimeout(() => showToast("success", "¡Éxito!", msg), 100);
      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  const columns: TableColumn[] = [
    {
      key: "numero_orden",
      label: "N° Orden",
      render: (v: string) => (
        <span className="font-mono font-bold text-blue-700 dark:text-blue-400 text-xs tracking-wide">{v}</span>
      ),
    },
    {
      key: "tipo_orden",
      label: "Tipo",
      render: (v: string, row: OrdenCompraResponse) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
          row.es_directa
            ? "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300"
            : "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300"
        }`}>{v}</span>
      ),
    },
    {
      key: "proveedor",
      label: "Proveedor",
      render: (v: string) => <span className="font-medium text-sm">{v}</span>,
    },
    {
      key: "bodega_destino",
      label: "Bodega destino",
      render: (v: string) => (
        <span className="text-xs text-gray-500 dark:text-gray-400">{v}</span>
      ),
    },
    {
      key: "fecha_movimiento",
      label: "Fecha",
      render: (v: string) => <span className="text-xs text-gray-500 dark:text-gray-400">{v}</span>,
    },
    {
      key: "fecha_entrega",
      label: "Entrega est.",
      render: (v: string) => v
        ? <span className="text-xs text-gray-500 dark:text-gray-400">{v}</span>
        : <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>,
    },
    {
      key: "cantidad_items",
      label: "Ítems",
      render: (v: number) => (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold
          bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 tabular-nums">{v}</span>
      ),
    },
    {
      key: "valor_total",
      label: "Total",
      render: (v: number) => (
        <span className="font-semibold text-gray-800 dark:text-gray-200 tabular-nums text-sm">
          {fmt(v)}
        </span>
      ),
    },
    {
      key: "estado",
      label: "Estado",
      render: (v: string) => {
        const badge = ESTADO_BADGE[v as EstadoOrden] ?? ESTADO_BADGE.BORRADOR;
        const label = ESTADO_LABEL[v as EstadoOrden] ?? v;
        return (
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${badge}`}>{label}</span>
        );
      },
    },
  ];

  const actions: TableAction[] = [
    {
      label: "Ver / Editar",
      icon: PencilIcon,
      onClick: (row: OrdenCompraResponse) => navigate(`/compras/ordenes/update-orden-compra/${row.id}`),
      variant: "primary",
    },
  ];

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
             message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }} className="space-y-6">

        <PageHeader
          title="Órdenes de Compra"
          subtitle="Gestión de órdenes de compra a proveedores"
          action={{
            label: "Nueva Orden",
            icon: PlusIcon,
            onClick: () => navigate("/compras/ordenes/new-orden-compra"),
            variant: "primary",
          }}
        />

        {/* Filtros */}
        <div className="flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <button key={f.value} onClick={() => setFiltro(f.value)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                filtro === f.value
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}>
              {f.label}
            </button>
          ))}
        </div>

        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={ordenes}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron órdenes de compra"
            showPagination={true}
            itemsPerPage={15}
            pageSizeOptions={[10, 15, 30, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default SearchOrdenesPage;