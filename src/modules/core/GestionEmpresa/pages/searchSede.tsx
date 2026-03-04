import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { useNavigate } from "react-router-dom";
import { SedeRecentsApi } from "../api";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "../../../../shared/components/common/searhDynamics";
import { searchGeneralApi } from "../../search/search.api";
import DataTable, {
  TableAction,
  TableColumn,
} from "../../../../shared/components/common/dataTable";
import { PencilIcon, PlusIcon } from "lucide-react";
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card from "../../../../shared/components/ui/Card";

interface Sede {
  id: number;
  codigo: string;
  nombre: string;
  empresa: string;
  tipo: string;
  estado: boolean;
}

const SedePage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [sedes, setSedes] = useState<Sede[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const navigate = useNavigate();

  //registros recientes
  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await SedeRecentsApi();
      setSedes(res);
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
    operation: 5,
    placeholder: "Buscar registros por codigo o nombre...",
    availableFilters: [],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setSedes(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (sede: Sede) => {
    navigate(`/config/update-sede/${sede.id}`);
  };

  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "nombre",
      label: "Nombre",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "codigo",
      label: "Codigo",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "tipo",
      label: "Tipo",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "is_active",
      label: "Estado",
      render: (value: number) => (
        <span
          className={`px-3 py-1 text-xs rounded-full font-medium ${
            value == 1
              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
              : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
          }`}
        >
          {value == 1 ? "Activo" : "Inactivo"}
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
          title="Sedes"
          subtitle="Gestiona sucursales y sedes de tu compañia."
          action={{
            label: "Nueva Sede",
            icon: PlusIcon,
            onClick: () => navigate("/config/new-sede"),
            variant: "primary",
          }}
        />

        {/* Barra de búsqueda y filtros */}
        <Card className="p-6">
          <UnifiedSearch
            config={searchConfig}
            onSearch={handleSearch}
            loading={isLoading}
          />
        </Card>

        {/* Tabla de resultados */}
        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={sedes}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron productos"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default SedePage;
