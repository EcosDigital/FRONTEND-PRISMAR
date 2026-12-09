import { useEffect, useState } from "react";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";
import { motion } from "framer-motion";


import Toast, { useToast } from "../../../../shared/components/common/toast";
import { useNavigate } from "react-router-dom";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "../../../../shared/components/common/searhDynamics";
import { searchGeneralApi } from "../../search/search.api";
import DataTable, { TableAction, TableColumn } from "../../../../shared/components/common/dataTable";
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card from "../../../../shared/components/ui/Card";
import { ComprobantesRecentsApi } from "../api";

interface Comprobante {
  id: number;
  modulo: string;
  nombre: string;
  consecutivo: number;
  is_active: boolean;
}

const ComprobantesPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [comprobante, setComprobante] = useState<Comprobante[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const navigate = useNavigate();

  //registros recientes
  const fetchRecents = async () => {
    try {
      setIsLoading(true)
      const res = await ComprobantesRecentsApi();
      setComprobante(res.data)
      
    } catch (error) {
      throw error
    } finally {
      setIsLoading(false)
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
    operation: 10,
    placeholder: "Buscar comprobantes por nombre o prefijo",
    availableFilters: [],
  };

  //handlers
  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setComprobante(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: Comprobante) => {
    navigate(`/config/update-comprobante/${item.id}`)
  }

  //configuracion de las columnas de la tabla
  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "modulo",
      label: "Modulo",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "nombre",
      label: "Nombre Comprobante",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "consecutivo",
      label: "Folio",
      render: (value: number) => (
        <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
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
  ]

  // Configuración de acciones de la tabla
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

         {/* Header con estadísticas */}
        <PageHeader
          title="Comprobantes"
          subtitle="Gestiona los encabezados contables"
          action={{
            label: "Nuevo Comprobante",
            icon: PlusIcon,
            onClick: () => navigate("/config/new-comprobante"),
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
            data={comprobante}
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
  )

};

export default ComprobantesPage
