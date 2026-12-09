import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import DataTable, {
  TableAction,
  TableColumn,
} from "../../../../shared/components/common/dataTable";
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card from "../../../../shared/components/ui/Card";
import type { ModuloDisponible } from "../types";
import { modulosDisponiblesApi, instalarModuloApi } from "../api";

const InstalarModulosPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [installingCode, setInstallingCode] = useState<string | null>(null);
  const [modulos, setModulos] = useState<ModuloDisponible[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const fetchDisponibles = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await modulosDisponiblesApi();
      setModulos(Array.isArray(data) ? data : []);
    } catch (error) {
      showToast("error", "Error", "No se pudieron cargar los módulos disponibles");
      setModulos([]);
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDisponibles();
  }, [fetchDisponibles]);

  const handleInstalar = async (modulo: ModuloDisponible) => {
    setInstallingCode(modulo.codigo);
    try {
      await instalarModuloApi(modulo.codigo);
      showToast(
        "success",
        "Módulo instalado",
        `"${modulo.nombre}" ya está disponible. Ve a Configurar Roles para agregarlo al menú.`
      );
      setModulos((prev) => prev.filter((m) => m.codigo !== modulo.codigo));
    } catch (error) {
      showToast("error", "Error", "No se pudo instalar el módulo");
    } finally {
      setInstallingCode(null);
    }
  };

  const columns: TableColumn[] = [
    {
      key: "codigo",
      label: "Código",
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
      key: "descripcion",
      label: "Descripción",
      render: (value: string) => (
        <span className="text-gray-500 dark:text-gray-400 line-clamp-1">{value}</span>
      ),
    },
  ];

  const actions: TableAction[] = [
    {
      label: "Instalar",
      icon: ArrowDownTrayIcon,
      onClick: handleInstalar,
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
          title="Instalar módulos"
          subtitle="Activa módulos nuevos del catálogo en tu cuenta, sin necesidad de volver a registrarte"
        />

        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={modulos}
            actions={actions}
            isLoading={isLoading || installingCode !== null}
            emptyMessage="Ya tienes instalados todos los módulos disponibles"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default InstalarModulosPage;
