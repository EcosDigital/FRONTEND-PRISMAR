import { useEffect, useState } from "react";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";
import { motion } from "framer-motion";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import { useNavigate } from "react-router-dom";
import { TercerosRecentsApi } from "../api";
import UnifiedSearch, { SearchConfig, SearchPayload } from "../../../../shared/components/common/searhDynamics";
import { searchGeneralApi } from "../../search/search.api";
import DataTable, { TableAction, TableColumn } from "../../../../shared/components/common/dataTable";
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card from "../../../../shared/components/ui/Card";

interface Tercero {
  id: number;
  nombre_completo: string;
  numero_documento: string;
  email: string;
  tellefono: string;
  estado: boolean;
}

const TercerosPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [tercero, setTercero] = useState<Tercero[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const navigate = useNavigate();

  //registros recientes
  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await TercerosRecentsApi();
      console.log(res.data);
      
      setTercero(res.data);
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
          formSuccess
        );
      }, 100);

      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  const searchConfig: SearchConfig = {
    operation: 5,
    placeholder: "Buscar terceros por nombre o numero de identificacion...",
    availableFilters: []
  }

  //handlers 
  const handleSearch = async (payload: SearchPayload) => {
    try {
        setIsLoading(true)
        const res = await searchGeneralApi(payload)
        setTercero(res.data)
    } catch (error) {
        throw error
    }finally {
        setIsLoading(false)
    }
  }

  const handleEdit = (tercero: Tercero) => {
    navigate(`/config/update-tercero/${tercero.id}`)
  }

  //configuracion de columnas de la tabla
  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "nombre_completo",
      label: "Nombre Completo",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "numero_documento",
      label: "Identificacion",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "email",
      label: "Email",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "telefono",
      label: "Telefono",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "estado",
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
          title="Terceros"
          subtitle="Administra la informacion basica de tus terceros"
          action={{
            label: "Nuevo Tercero",
            icon: PlusIcon,
            onClick: () => navigate("/config/new-tercero"),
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
            data={tercero}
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

export default TercerosPage;
