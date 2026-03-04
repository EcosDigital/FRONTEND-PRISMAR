import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";

import Card from "../../../../shared/components/ui/Card";
import { useToast } from "../../../../shared/components/common/toast";
import Toast from "../../../../shared/components/common/toast";

import { productsRcentsApi } from "../api";
import { searchGeneralApi } from "../../search/search.api";

// Importar los componentes reutilizables
import PageHeader from "../../../../shared/components/common/pageHeader";
import UnifiedSearch, {SearchConfig, SearchPayload} from "../../../../shared/components/common/searhDynamics";
import DataTable, {
  TableColumn,
  TableAction,
} from "../../../../shared/components/common/dataTable";

interface Product {
  id: number;
  name: string;
  category: string;
  price: string;
  stock: number;
}

const ProductsPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const navigate = useNavigate();

  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await productsRcentsApi();
      setProducts(res.data);
    } catch (error) {
      throw error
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
  operation: 1,
  placeholder: "Buscar productos por nombre, código, descripción...",
  availableFilters: [
    {
      id: "estado",
      label: "Estado",
      type: "estado",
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

  // Handlers
  const handleSearch = async (payload : SearchPayload) => {
    try {
      
      setIsLoading(true)
      const res = await searchGeneralApi(payload)
      
      setProducts(res.data)
    } catch (error) { 
      throw error
    }finally {
      setIsLoading(false)
    }
  };

  const handleEdit = (product: Product) => {
    navigate(`/config/update-product/${product.id}`);
  };

  // Configuración de columnas de la tabla
  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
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
      key: "nombre",
      label: "Nombre",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "verssion",
      label: "Version",
      render: (value: string) => (
        <span className="font-semibold text-green-600 dark:text-green-400">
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
          title="Productos y Servicios"
          subtitle="Administra tus productos de software de forma eficiente"
          action={{
            label: "Nuevo Producto",
            icon: PlusIcon,
            onClick: () => navigate("/config/new-product"),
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

        {/* Tabla de productos */}
        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={products}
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

export default ProductsPage;