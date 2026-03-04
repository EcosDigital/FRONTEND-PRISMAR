import React, { useEffect, useState } from "react";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import { useNavigate } from "react-router-dom";
import { UsuariosRecentsApi } from "../api";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "../../../../shared/components/common/searhDynamics";
import { searchGeneralApi } from "../../search/search.api";
import DataTable, { TableAction, TableColumn } from "../../../../shared/components/common/dataTable";
import { KeyIcon, PencilIcon, PlusIcon } from "lucide-react";
import { motion } from "framer-motion";
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card from "../../../../shared/components/ui/Card";

interface Usuario {
  id: number;
  email: string;
  tercero: string;
  rol: string;
  is_active: boolean;
}

const UsuariosPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<Usuario[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const navigate = useNavigate();

  //registros recientes
  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await UsuariosRecentsApi();
      setData(res.data);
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
    placeholder: "Buscar usuarios por email o nombre del tercero",
    availableFilters: [],
  };

  //handlers
  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setData(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (Usuario: Usuario) => {
    navigate(`/config/update-user/${Usuario.id}`);
  };

  //configuracion de columnas de la tabla
  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "email",
      label: "Email",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "tercero",
      label: "Tercero",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "rol",
      label: "Rol",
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
  ]

   // Configuración de acciones de la tabla
  const actions: TableAction[] = [
    {
      label: "Editar",
      icon: PencilIcon,
      onClick: handleEdit,
      variant: "primary",
    },
    {
      label: "Cambiar Contraseña",
      icon: KeyIcon,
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
          title="Usuarios"
          subtitle="Administra el acceso de tus usuarios"
          action={{
            label: "Nuevo Usuario",
            icon: PlusIcon,
            onClick: () => navigate("/config/new-user"),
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

        {/* Tabla de resultados */}
        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={data}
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


export default UsuariosPage
