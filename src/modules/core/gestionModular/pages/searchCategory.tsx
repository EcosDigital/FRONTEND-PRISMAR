import { useEffect, useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import PageHeader from "../../../../shared/components/common/pageHeader";
import { useNavigate } from "react-router-dom";
import Card from "../../../../shared/components/ui/Card";
import UnifiedSearch, { SearchConfig, SearchPayload } from "../../../../shared/components/common/searhDynamics";
import DataTable, { TableAction, TableColumn } from "../../../../shared/components/common/dataTable";

import { productsRcentsApi, categoryRecentsApi } from "../api";
import { searchGeneralApi } from "../../search/search.api";
import { options } from "../../../../shared/types/index";

interface Category {
  id: number;
  codigo: string;
  name: string;
  product: string;
  estado: string;
  created_at: string;
}

const CategoryPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [categorias, setCategorias] = useState<Category[]>([]);
  const [products, setProducts] = useState<options[]>([])
  const { toast, showToast, hideToast } = useToast();
  
  // ✅ CRÍTICO: Ref para evitar múltiples llamadas
  const hasLoadedInitialData = useRef(false);
  const hasShownSuccessToast = useRef(false);

  const navigate = useNavigate();

  const fetchRecents = useCallback(async () => {
    if (hasLoadedInitialData.current) return;
    hasLoadedInitialData.current = true;

    try {
      setIsLoading(true);
      
      const res = await categoryRecentsApi();
      setCategorias(res.data);
      
    } catch (error) {
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  const fetchProducts = async () => {
    try {
      const res = await productsRcentsApi()
      if (!Array.isArray(res.data)) {
          showToast("error", "Error", "Error al cargar la lista de productos");
          setProducts([]);
          return;
        }

        const arrayJson = res.data.map((item: any) => ({
          id: item.id,
          name: item.nombre,
        }));

        setProducts(arrayJson)

    } catch (error) {
      showToast("error", "Error", "No se pudieron cargar los productos");
        setProducts([]);
    }
  }
  
  //datos inciiales
  useEffect(() => {
    fetchProducts();
    fetchRecents();
  }, []);

  // ✅ OPTIMIZADO: Mostrar toast de éxito solo UNA VEZ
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
          formSuccess
        );
      }, 100);

      // ✅ CORRECCIÓN: Limpiar la clave correcta
      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  const searchConfig: SearchConfig = {
    operation: 2,
    placeholder: "Buscar categoria por nombre o codigo",
    availableFilters: [
      {
        id: "estado",
        label: "Estado",
        type: "estado",
        enabled: true
      },
      {
        id: "id_tipo_registro",
        label: "Producto",
        type: "tipo",
        options: products,
        enabled: true
      },
      {
        id: "fecha_creacion",
        label: "Rango de Fecha de Creación",
        type: "dateRange",
        enabled: true
      }
    ]
  };

  // ✅ OPTIMIZADO: Handler de búsqueda con mejor manejo de errores
  const handleSearch = useCallback(async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setCategorias(res.data);

    } catch (error) {
      showToast("error", "Error", "Error al realizar la búsqueda");
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  // ✅ OPTIMIZADO: Handler de edición
  const handleEdit = useCallback((category: Category) => {
    navigate(`/config/update-category/${category.id}`);
  }, [navigate]);

  // Configuración de columnas
  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: number) => <span className="font-semibold">{value}</span>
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
          title="Categorias"
          subtitle="Administra tus categorias de software de forma eficiente"
          action={{
            label: "Nueva Categoria",
            icon: PlusIcon,
            onClick: () => navigate("/config/new-category"),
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
            data={categorias}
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

export default CategoryPage;