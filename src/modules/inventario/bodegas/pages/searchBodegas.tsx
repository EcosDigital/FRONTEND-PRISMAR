import { useEffect, useState } from "react";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import Toast, { useToast } from "../../../../shared/components/common/toast.tsx";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "../../../../shared/components/common/searhDynamics.tsx";
import { searchGeneralApi } from "../../../core/search/search.api.ts";
import DataTable, {
  TableAction,
  TableColumn,
} from "../../../../shared/components/common/dataTable.tsx";
import PageHeader from "../../../../shared/components/common/pageHeader.tsx";
import Card from "../../../../shared/components/ui/Card.tsx";
import { BodegasRecentsApi } from "../api.ts";
import { BodegaResponse } from "../type.ts";

const SearchBodegasPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [bodegas, setBodegas] = useState<BodegaResponse[]>([]);
  const { toast, showToast, hideToast } = useToast();
  const navigate = useNavigate();

  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await BodegasRecentsApi();
      setBodegas(res.data);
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
    operation: 11, // ajusta el código de operación según tu backend
    placeholder: "Buscar bodegas por nombre o código",
    availableFilters: [],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setBodegas(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: BodegaResponse) => {
    navigate(`/inventario/update-bodega/${item.id}`);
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
      label: "Bodega",
      render: (value: string) => (
        <span className="font-semibold">{value}</span>
      ),
    },
    {
      key: "tipo_bodega",
      label: "Tipo",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "is_central",
      label: "Central",
      render: (value: boolean) => (
        <span
          className={`px-3 py-1 text-xs rounded-full font-medium ${
            value
              ? "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300"
              : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
          }`}
        >
          {value ? "Central" : "Secundaria"}
        </span>
      ),
    },
    {
      key: "permite_ventas",
      label: "Ventas",
      render: (value: boolean) => (
        <span
          className={`px-3 py-1 text-xs rounded-full font-medium ${
            value
              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
              : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
          }`}
        >
          {value ? "Sí" : "No"}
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
          {value ? "Activa" : "Inactiva"}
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
          title="Bodegas"
          subtitle="Gestiona los almacenes y puntos de stock"
          action={{
            label: "Nueva Bodega",
            icon: PlusIcon,
            onClick: () => navigate("/inventario/new-bodega"),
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
            data={bodegas}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron bodegas"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default SearchBodegasPage;