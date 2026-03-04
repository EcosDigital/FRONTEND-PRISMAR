import { useParams } from "react-router-dom";
import { TrashIcon } from "lucide-react";
import { motion } from "framer-motion";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import PageHeader from "../../../../shared/components/common/pageHeader";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { SubFuncionRequest } from "../types";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { useEffect, useMemo, useState } from "react";
import { list } from "../../../../shared/types";
import {
  DeleteSubFuncionApi,
  funcionRecentsApi,
  registerSubFuncionApi,
  SubByIdFuncion,
} from "../api";
import DataTable, {
  TableAction,
  TableColumn,
} from "../../../../shared/components/common/dataTable";

interface SubFuncion {
  id: number;
  name: string;
  ruta_acceso: string;
}

const SubFunciones: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();
  const { id } = useParams<{ id: string }>();

  const [isLoading, setIsLoading] = useState(false);
  const [listFuncion, setListFuncion] = useState<list[]>([]);
  const [data, setData] = useState<SubFuncion[]>([]);

  const formConfig: FormBuilderConfig<SubFuncionRequest> = {
    title: "",
    subtitle: "",
    editTitle: "",
    editSubtitle: "",
    defaultValues: {
      id_funcion: 0,
      nombre: "",
      ruta_acceso: "",
    },
    rows: [
      {
        cols: 3,
        columns: [
          {
            type: "select",
            name: "id_funcion",
            label: "Funcion",
            required: "Debe seleccionar una Funcion",
            options: listFuncion,
            isSearchable: false,
            isClearable: false,
            disabled: false,
          },
          {
            type: "text",
            name: "nombre",
            label: "Nombre",
            placeholder: "Sedes",
            required: "Debes redactar un nombre",
            minLength: 3,
            maxLength: 100,
          },
          {
            type: "text",
            name: "ruta_acceso",
            label: "Ruta de Acceso",
            placeholder: "/inventario/movimiento-baja",
            required: "Debe anexar una ruta de acceso",
            minLength: 3,
            maxLength: 100,
          },
        ],
      },
    ],
  };

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: SubFuncionRequest, isEditMode: boolean) => {
        try {
          await registerSubFuncionApi(data);
        } catch (error) {
        } finally {
          if (id) {
            fetchData(parseInt(id.toString()));
          }
        }
      },
      onLoadData: async (id: string | number) => {
        try {
          const dato = parseInt(id.toString());
          const results = [{ id_funcion: dato }];
          return results[0];
        } catch (error) {}
      },
    }),
    []
  );

  const fetchFucion = async () => {
    try {
      const res = await funcionRecentsApi();

      if (!Array.isArray(res.data)) {
        setListFuncion([]);
        return;
      }

      const arrayJson = res.data.map((item: any) => ({
        value: item.id,
        label: item.nombre,
      }));

      setListFuncion(arrayJson);
    } catch (error) {
      setListFuncion([]);
    }
  };

  const fetchData = async (id_funcion: number) => {
    try {
      setIsLoading(true);
      const res = await SubByIdFuncion(id_funcion);
      setData(res);
    } catch (error) {
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFucion();
    if (id) {
      fetchData(parseInt(id.toString()));
    }
  }, []);

  //configuracion de columnas
  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: number) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "nombre",
      label: "Nombre",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "ruta_acceso",
      label: "Ruta Acceso",
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
  ];

  const handleDelete = async (sub: SubFuncion) => {
    try {
      setIsLoading(true);
      await DeleteSubFuncionApi(sub.id);
    } catch (error) {
      setIsLoading(false);
    } finally {
      if (id) {
        fetchData(parseInt(id.toString()));
      }
    }
  };

  //configurar acciones (tabla)
  const acctions: TableAction[] = [
    {
      label: "Eliminar",
      icon: TrashIcon,
      onClick: handleDelete,
      variant: "danger",
    },
  ];

  return (
    <div className="min-h-screen">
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
          title="SubFunciones"
          subtitle="Relacionas tus subfunciones para mayor control."
        />

        <FormBuilder<SubFuncionRequest>
          config={formConfig}
          handlers={formHandlers}
          redirectPath=""
          successMessages={{
            create: "Registro exitoso!",
          }}
          onError={(error) => {
            showToast(
              "error",
              "Error",
              error.response?.data?.error ||
                "Ocurrió un error al procesar el formulario"
            );
          }}
          submitButtonText={"Registrar"}
          cancelButtonText="Cancelar"
          editSubmitText="Actualizando modulo..."
          createSubmitText="Registrando modulo..."
        />

        <DataTable
          columns={columns}
          data={data}
          actions={acctions}
          isLoading={isLoading}
          emptyMessage="No se encontraron registros"
          showPagination={true}
          itemsPerPage={10}
          pageSizeOptions={[1, 2, 3, 5]}
        />
      </motion.div>
    </div>
  );
};

export default SubFunciones;
