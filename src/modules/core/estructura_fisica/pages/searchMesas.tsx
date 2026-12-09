import React, { useEffect, useState } from "react";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import { useNavigate } from "react-router-dom";
import { MesasRecentsApi } from "../api";
import { MesaListItem } from "../types";
import DataTable, { TableAction, TableColumn } from "../../../../shared/components/common/dataTable";
import { PencilIcon, PlusIcon } from "lucide-react";
import { motion } from "framer-motion";
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card from "../../../../shared/components/ui/Card";

const SearchMesasPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<MesaListItem[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const navigate = useNavigate();

  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await MesasRecentsApi();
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

  const handleEdit = (mesa: MesaListItem) => {
    navigate(`/config/estructura-fisica/${mesa.id}`);
  };

  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: number) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "codigo",
      label: "Código",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "nombre",
      label: "Nombre",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "estado",
      label: "Estado",
      render: (value: string) => (
        <span
          className={`px-3 py-1 text-xs rounded-full font-medium ${
            value === "Disponible"
              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
              : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
          }`}
        >
          {value}
        </span>
      ),
    },
    {
      key: "is_active",
      label: "Activa",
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
          title="Mesas"
          subtitle="Administra las mesas físicas del negocio"
          action={{
            label: "Nueva Mesa",
            icon: PlusIcon,
            onClick: () => navigate("/config/estructura-fisica/nueva"),
            variant: "primary",
          }}
        />

        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={data}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron mesas"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default SearchMesasPage;
