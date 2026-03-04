import React, { useEffect, useMemo, useState } from "react";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import { list } from "../../../../shared/types";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { RolRequest } from "../types";
import { RegisterRolesApi, RolesRecentsApi } from "../api";
import DataTable, {
  TableAction,
  TableColumn,
} from "../../../../shared/components/common/dataTable";
import { PencilIcon } from "lucide-react";
import { motion } from "framer-motion";
import PageHeader from "../../../../shared/components/common/pageHeader";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { TipoRolesApi } from "../../referenciales/api";

interface Roles {
  id: number;
  name: string;
  tipo: string;
}

const Roles: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [listTipo, setListTipo] = useState<list[]>([]);
  const [data, setData] = useState<Roles[]>([]);

  const formConfig: FormBuilderConfig<RolRequest> = {
    title: "",
    subtitle: "",
    editTitle: "",
    editSubtitle: "",
    defaultValues: {},
    rows: [
      {
        cols: 3,
        columns: [
          {
            type: "text",
            name: "nombre",
            label: "Nombre",
            required: "Debe anexar el nombre",
          },
          {
            type: "select",
            name: "id_tipo",
            label: "Tipo",
            required: "Debe seleccionar el tipo",
            options: listTipo,
          },
          {
            type: "number",
            name: "intentos_login",
            label: "Intentos Login",
            required: "Anexe la cantidad maxima de login",
          },
        ],
      },
      {
        cols: 2,
        columns: [
          {
            type: "checkbox",
            name: "is_multisession",
            label: "Multisession",
          },
          {
            type: "checkbox",
            name: "is_externo",
            label: "Externo",
          },
        ],
      },
    ],
  };

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: RolRequest, isEditMode: boolean) => {
        try {
          if (isEditMode) {
            await RegisterRolesApi(data);
          }else {
            //await
          }
          

        } catch (error) {
        } finally {
             fetchData();
        }
      },
      onLoadData: async () => {
        
      },
    }),
    [],
  );

  const fetchTipoRol = async () => {
    try {
          const res = await TipoRolesApi();
    
          if (!Array.isArray(res.data)) {
            setListTipo([]);
            return;
          }
    
          const arrayJson = res.data.map((item: any) => ({
            value: item.id,
            label: item.nombre,
          }));
    
          setListTipo(arrayJson);
        } catch (error) {
          setListTipo([]);
        }
  }

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const res = await RolesRecentsApi();
      setData(res.data);
    } catch (error) {
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTipoRol()
    fetchData();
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
      render: (value: string) => <span className="font-semibold">{value}</span>,
    },
    {
      key: "tipo",
      label: "Tipo",
      render: (value: string) => (
        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
      
    },
  ];

  const handleEdit = async (id: number) => {
    console.log(id);
    
  };

  //configurar acciones (tabla)
  const acctions: TableAction[] = [
    {
      label: "",
      icon: PencilIcon,
      onClick: handleEdit,
      variant: "primary",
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
          title="Roles"
          subtitle="Configura los roles de tus usuarios"
        />

        <FormBuilder<RolRequest>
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
                "Ocurrió un error al procesar el formulario",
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

export default Roles
