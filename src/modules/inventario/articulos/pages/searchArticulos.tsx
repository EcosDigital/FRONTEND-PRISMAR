import { useEffect, useState } from "react";
import { PlusIcon, PencilIcon, ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import { motion } from "framer-motion";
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
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card from "../../../../shared/components/ui/Card";
import { ArticulosRecentsApi } from "../api";
import { ArticuloResponse } from "../type";

const SearchArticulosPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [articulos, setArticulos] = useState<ArticuloResponse[]>([]);
  const { toast, showToast, hideToast } = useToast();
  const navigate = useNavigate();

  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await ArticulosRecentsApi();
      setArticulos(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecents();
  }, []);

  useEffect(() => {
    const formSuccess = sessionStorage.getItem("formSuccess");
    if (formSuccess) {
      setTimeout(() => {
        const isUpdate = formSuccess.toLowerCase().includes("actualizado");
        showToast("success", isUpdate ? "¡Actualizado!" : "¡Éxito!", formSuccess);
      }, 100);
      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  const searchConfig: SearchConfig = {
    operation: 12,
    placeholder: "Buscar artículos por nombre o código",
    availableFilters: [],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setArticulos(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: ArticuloResponse) => {
    navigate(`/inventario/update-articulo/${item.id}`);
  };

  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: number) => (
        <span className="font-semibold">{value}</span>
      ),
    },
    {
      key: "codigo",
      label: "Código",
      render: (value: string) => (
        <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs font-mono font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "nombre",
      label: "Artículo",
      render: (value: string) => (
        <span className="font-semibold">{value}</span>
      ),
    },
    {
      key: "grupo_articulo",
      label: "Grupo",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "unidad_medida",
      label: "Unidad",
      render: (value: string) => (
        <span className="px-3 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "factor_unidad_base",
      label: "Factor",
      render: (value: number) => (
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {value}
        </span>
      ),
    },
    {
      key: "is_active",
      label: "Estado",
      render: (value: boolean) => (
        <span
          className={`px-3 py-1 text-xs rounded-full font-medium ${
            value
              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
              : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
          }`}
        >
          {value ? "Activo" : "Inactivo"}
        </span>
      ),
    },
  ];

  const actions: TableAction[] = [
    {
      label: "Editar",
      icon: PencilIcon,
      onClick: handleEdit,
      variant: "primary",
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
          title="Artículos"
          subtitle="Gestiona el catálogo de productos e insumos"
          actions={[
            {
              label: "Carga masiva",
              icon: ArrowUpTrayIcon,
              onClick: () => navigate("/inventario/import-articulos"),
              variant: "success",
            },
            {
              label: "Nuevo Artículo",
              icon: PlusIcon,
              onClick: () => navigate("/inventario/new-articulo"),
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
            data={articulos}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron artículos"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default SearchArticulosPage;