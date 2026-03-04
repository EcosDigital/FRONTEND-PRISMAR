import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import PageHeader from "../../../../shared/components/common/pageHeader";
import { PencilIcon, PlusIcon, CogIcon } from "lucide-react";
import Card from "../../../../shared/components/ui/Card";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "../../../../shared/components/common/searhDynamics";
//import { searchGeneralApi } from "../../../../api/business/general";
import DataTable, {
  TableAction,
  TableColumn,
} from "../../../../shared/components/common/dataTable";
import { funcionRecentsApi, modulesRecentsApi } from "../api";
import { searchGeneralApi } from "../../search/search.api";
import { options } from "../../../../shared/types";

interface Funcion {
  id: number;
  id_modulo: number;
  name: string;
  estado: boolean;
}

const FuncionPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [funciones, setFunciones] = useState<Funcion[]>([]);
  const { toast, showToast, hideToast } = useToast();
  const [modulos, setModulos] = useState<options[]>([]);

  const hasShownSuccessToast = useRef(false);

  const navigate = useNavigate();

  //registros recientes
  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await funcionRecentsApi();
      setFunciones(res.data);
    } catch (error) {
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchModulos = async () => {
    try {
      
      const res = await modulesRecentsApi();
      if (!Array.isArray(res.data)) {
        showToast("error", "Error", "Error al cargar la lista de productos");
        setModulos([]);
        return;
      }

      const arrayJson = res.data.map((item: any) => ({
        id: item.id,
        name: item.nombre,
      }));
      

      setModulos(arrayJson);
    } catch (error) {
      setModulos([]);
    }
  };

  useEffect(() => {
    fetchRecents();
    fetchModulos();
  }, []);

  //toast automatico
  useEffect(() => {
    if (hasShownSuccessToast.current) return;

    const formSuccess = sessionStorage.getItem("formSuccess");

    if (formSuccess) {
      hasShownSuccessToast.current = true;

      setTimeout(() => {
        const isUpdate = formSuccess.toLowerCase().includes("actualizado");
        showToast(
          "success",
          isUpdate ? "¡Actualizado!" : "¡Éxito!",
          formSuccess,
        );
      }, 100);

      // ✅ CORRECCIÓN: Limpiar la clave correcta
      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  //configuracion de busqueda
  const searchConfig: SearchConfig = {
    operation: 4,
    placeholder: "Buscar Funciones por nombre",
    availableFilters: [
      {
        id: "estado",
        label: "Estado",
        type: "estado",
        enabled: true,
      },
      {
        id: "id_tipo_registro",
        label: "Modulo",
        type: "tipo",
        options: modulos,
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

  //handler de busqueda
  const handleSearch = useCallback(
    async (payload: SearchPayload) => {
      try {
        setIsLoading(true);
        const res = await searchGeneralApi(payload);
        setFunciones(res.data);
      } catch (error) {
        showToast("error", "Error", "Error al realizar la búsqueda");
      } finally {
        setIsLoading(false);
      }
    },
    [showToast],
  );

  //configuracion de columnas
  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: number) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "producto",
      label: "Producto",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "modulo",
      label: "Modulo",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "nombre",
      label: "Funcion",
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

  //handle edit (registro)
  const handleEdit = useCallback(
    (funcion: Funcion) => {
      navigate(`/config/update-funcion/${funcion.id}`);
    },
    [navigate],
  );

  const handleConf = useCallback(
    (funcion: Funcion) => {
      navigate(`/config/subfuncions/${funcion.id}`);
    },
    [navigate],
  );

  //configurar acciones (tabla)
  const actions: TableAction[] = [
    {
      label: "Editar",
      icon: PencilIcon,
      onClick: handleEdit,
      variant: "primary",
    },
    {
      label: "Configurar",
      icon: CogIcon,
      onClick: handleConf,
      variant: "secondary",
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
          title="Funciones"
          subtitle="Administra tus funciones de software de forma eficiente"
          action={{
            label: "Nueva Funcion",
            icon: PlusIcon,
            onClick: () => navigate("/config/new-funcion"),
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
            data={funciones}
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

export default FuncionPage;
