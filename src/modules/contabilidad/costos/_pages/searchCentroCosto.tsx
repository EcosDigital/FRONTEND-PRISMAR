import { useEffect, useState } from "react";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import Toast, { useToast } from "@/shared/components/common/toast.tsx";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "@/shared/components/common/searhDynamics.tsx";
import { searchGeneralApi } from "../../../core/search/search.api.ts";
import DataTable, {
  TableAction,
  TableColumn,
} from "@/shared/components/common/dataTable.tsx";
import PageHeader from "@/shared/components/common/pageHeader.tsx";
import Card from "@/shared/components/ui/Card.tsx";
import { CentrosCostoRecentsApi } from "../api.ts";
import { CostosResponse } from "../type.ts";

const SearchCentrosCostoPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [centrosCosto, setCentrosCosto] = useState<CostosResponse[]>([]);
  const { toast, showToast, hideToast } = useToast();
  const navigate = useNavigate();

  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await CentrosCostoRecentsApi();
      
      setCentrosCosto(res.data);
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
        showToast(
          "success",
          isUpdate ? "¡Actualizado!" : "¡Éxito!",
          formSuccess,
        );
      }, 100);
      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  const searchConfig: SearchConfig = {
    operation: 12, // ajusta el código de operación según tu backend
    placeholder: "Buscar centros de costo por nombre o código",
    availableFilters: [],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setCentrosCosto(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: CostosResponse) => {
    navigate(`/costos/update-centro-costo/${item.id}`);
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
      label: "Centro de Costo",
      render: (value: string) => (
        <span className="font-semibold">{value}</span>
      ),
    },
    {
      key: "area",
      label: "Área",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value || "—"}
        </span>
      ),
    },
    {
      key: "unidad",
      label: "Unidad Funcional",
      render: (value: string) => (
        <span className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full text-xs font-medium">
          {value || "—"}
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
          title="Centros de Costo"
          subtitle="Gestiona los centros de costo de la organización"
          action={{
            label: "Nuevo Centro de Costo",
            icon: PlusIcon,
            onClick: () => navigate("/costos/new-centro-costo"),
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
            data={centrosCosto}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron centros de costo"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default SearchCentrosCostoPage;