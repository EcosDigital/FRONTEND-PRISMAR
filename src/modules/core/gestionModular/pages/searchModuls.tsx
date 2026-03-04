import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  PlusIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import { useNavigate } from "react-router-dom";
import DataTable, {
  TableAction,
  TableColumn,
} from "../../../../shared/components/common/dataTable";
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card from "../../../../shared/components/ui/Card";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "../../../../shared/components/common/searhDynamics";
import { options } from "../../../../shared/types";
import { productsRcentsApi, modulesRecentsApi, } from "../api";
import { searchGeneralApi } from "../../search/search.api";

interface Module {
  id: number;
  codigo: string;
  name: string;
  producto: string;
  categoria: string;
  estado: boolean;
  creted_at: string;
}

const ModulePage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [Module, setModule] = useState<Module[]>([]);
  const [products, setProducts] = useState<options[]>([]);
  const { toast, showToast, hideToast } = useToast();


  const navigate = useNavigate();

  const fetchProducts = async () => {
    try {
      const res = await productsRcentsApi();
      if (!Array.isArray(res.data)) {
        showToast("error", "Error", "Error al cargar la lista de productos");
        setProducts([]);
        return;
      }

      const arrayJson = res.data.map((item: any) => ({
        id: item.id,
        name: item.nombre,
      }));

      setProducts(arrayJson);
    } catch (error) {
      //showToast("error", "Error", "No se pudieron cargar los productos");
      setProducts([]);
    }
  };

  const fetchRecents = useCallback(async () => {
    try {
      setIsLoading(true);

      const res = await modulesRecentsApi();
      setModule(res.data);
    } catch (error) {
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  //datos inciiales
  useEffect(() => {
    fetchRecents();
    fetchProducts();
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

  const handleEdit = (module: Module) => {
    navigate(`/config/update-module/${module.id}`);
  };

  const searchConfig: SearchConfig = {
    operation: 3,
    placeholder: "Buscar modulo por nombre, codigo y/o tipo",
    availableFilters: [
      {
        id: "estado",
        label: "Estado",
        type: "estado",
        enabled: true,
      },
      {
        id: "id_tipo_registro",
        label: "Producto",
        type: "tipo",
        options: products,
        enabled: true,
      },
      {
        id: "fecha_creacion",
        label: "Rango de Fecha de Creación",
        type: "dateRange",
        enabled: true,
      },
    ],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setModule(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };



  //configuracion de columnas
  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: number) => <span className="font-semibold">{value}</span>,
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
      key: "nombre",
      label: "Nombre",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "producto",
      label: "Producto",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "categoria",
      label: "Categoría",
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

  //configuracion accion de la tabla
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
          title="Modúlos"
          subtitle="Controla todos tus modulos de forma estructurada"
          action={{
            label: "Nuevo Modúlo",
            icon: PlusIcon,
            onClick: () => navigate("/config/new-module"),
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

        {/* Tabla de registros */}
        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={Module}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron registros"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>

      
    </>
  );
};

export default ModulePage;
