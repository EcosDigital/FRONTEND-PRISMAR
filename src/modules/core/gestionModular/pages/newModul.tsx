import { useParams } from "react-router-dom";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import { list } from "../../../../shared/types";
import { useEffect, useState } from "react";
import {
  productsRcentsApi,
  CategoryByIdProduct,
  ByIdModuleApi,
  registerModuleApi,
  updateModuleApi,
  modulesRecentsApi,
} from "../api";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { ModuleRequest } from "../types";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { EstadoModuleApi } from "../../referenciales/api";

export interface modules {
  value: number;
  label: string;
  icon?: any;
  bg_color?: string;
  br_color?: string;
  path?: string;
}

const ModuleForm: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();
  const { id } = useParams<{ id: string }>();

  const [listProduct, setListProduct] = useState<list[]>([]);
  const [listCategory, setListCategory] = useState<list[]>([]);
  const [estadoModule, setEstadoModule] = useState<list[]>([]);
  const [listModules, setListModules] = useState<modules[]>([]);

  const isEditMode = !!id && !isNaN(Number(id));
  const submitButtonText = isEditMode ? "Actualizar" : "Registrar";

  const fetchProducts = async () => {
    try {
      const res = await productsRcentsApi();

      if (!Array.isArray(res.data)) {
        setListProduct([]);
        return;
      }

      const arrayJson = res.data.map((item: any) => ({
        value: item.id,
        label: item.nombre,
      }));

      setListProduct(arrayJson);
    } catch (error) {
      setListProduct([]);
    }
  };

  const fetchCategory = async (id_producto: number) => {
    try {
      const res = await CategoryByIdProduct(id_producto);

      if (!Array.isArray(res)) {
        setListProduct([]);
        return;
      }

      const arrayJson = res.map((item: any) => ({
        value: item.id,
        label: item.nombre,
      }));

      setListCategory(arrayJson);
    } catch (error) {
      setListProduct([]);
    }
  };

  const fetchEstadoModule = async () => {
    try {
      const res = await EstadoModuleApi();

      if (!Array.isArray(res.data)) {
        setEstadoModule([]);
        return;
      }

      const arrayJson = res.data.map((item: any) => ({
        value: item.id,
        label: item.nombre,
      }));

      setEstadoModule(arrayJson);
    } catch (error) {
      setEstadoModule([]);
    }
  };

  const fetchAllModules = async () => {
    try {
      const res = await modulesRecentsApi();

      if (!Array.isArray(res.data)) {
        setListModules([]);
        return;
      }

      const arrayJson = res.data.map((item: any) => ({
        value: item.id,
        label: item.nombre,
      }));

      setListModules(arrayJson);
    } catch (error) {
      setListModules([]);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchEstadoModule();
    fetchAllModules();
  }, []);

  const handleModuloAdd = () => {
    console.log("okk");
  };

  //formconfig (formulario)
  const formConfig: FormBuilderConfig<ModuleRequest> = {
    title: "Registro de Modulos",
    subtitle: "Complete todo los datos para registrar el modulo",
    editTitle: "Editar Modulo",
    editSubtitle: "Actualiza los datos del modulo",
    defaultValues: {
      id_producto: 0,
      id_category: 0,
      codigo: "",
      nombre: "",
      descripcion: "",
      orden_lista: 1,
      is_active: true,
    },
    rows: [
      {
        cols: 3,
        columns: [
          {
            type: "text",
            name: "codigo",
            label: "Código",
            placeholder: "CT-001",
            required: "El código es obligatorio",
            minLength: 3,
            maxLength: 12,
            pattern: /^[A-Z0-9-]+$/,
            patternMessage: "Solo mayúsculas, números y guiones",
            disabledOnEdit: true,
          },
        ],
      },
      {
        cols: 2,
        columns: [
          {
            type: "select",
            name: "id_producto",
            label: "Producto",
            required: "El producto es obligatorio",
            options: listProduct,
            onChange: (value) => {
              if (value) fetchCategory(Number(value));
            },
          },
          {
            type: "select",
            name: "id_category",
            label: "Categoria",
            required: "La categoria es obligatoria",
            options: listCategory,
            isSearchable: true,
            isClearable: true,
          },
        ],
      },
      {
        cols: 2,
        columns: [
          {
            type: "text",
            name: "nombre",
            label: "Nombre del Modulo",
            placeholder: "Enterprise Resource Planning System",
            required: "El nombre es obligatorio",
            minLength: 3,
            maxLength: 100,
          },
          {
            type: "number",
            name: "orden_lista",
            label: "Orden Lista",
            placeholder: "1",
            required: "El orden de lista es obligatorio",
            minLength: 1,
            maxLength: 2,
          },
        ],
      },
      {
        cols: 4,
        columns: [
          {
            type: "select",
            name: "id_estado",
            label: "Estado",
            required: "El estado es obligatorio",
            options: estadoModule,
          },
          {
            type: "checkbox",
            name: "es_interno",
            label: "Interno",
          },
        ],
      },
      {
        cols: 4,
        columns: [
          {
            type: "text",
            name: "color",
            label: "Color",
          },
          {
            type: "text",
            name: "bg_color",
            label: "bg color",
          },
          {
            type: "text",
            name: "border_color",
            label: "border_Color",
          },
          {
            type: "text",
            name: "icono",
            label: "icono",
          },
        ],
      },
      {
        cols: 1,
        columns: [
          {
            type: "textarea",
            name: "descripcion",
            label: "Descripción",
            required: "La descripción es obligatoria",
            minLength: 20,
            maxLength: 500,
            rows: 4,
          },
        ],
      },
      {
        cols: 1,
        columns: [
          {
            type: "text",
            name: "migration_path",
            label: "Migraciones",
          },
        ],
      },
      {
        cols: 1,
        columns: [
          {
            type: "checkbox-list",
            name: "dependencias",
            label: "Dependencias",
            options: listModules,
            showSearch: true,
          },
        ],
      },
      {
        cols: 2,
        columns: [
          {
            type: "switch",
            name: "is_active",
            label: "Estado",
            activeLabel: "Producto Activo",
            inactiveLabel: "Producto Inactivo",
            activeDescription: "Visible para usuarios",
            inactiveDescription: "Oculto",
          },
        ],
      },
    ],
  };
  const formHandlers = {
    onSubmit: async (data: ModuleRequest, isEditMode: boolean) => {
      try {
        if (isEditMode && id) {
          await updateModuleApi(parseInt(id), data);
        } else {
          await registerModuleApi(data);
        }
      } catch (error) {
        throw error;
      }
    },

    onLoadData: async (id: string | number) => {
      try {
        const result = await ByIdModuleApi(parseInt(id.toString()));
        const data = result[0];
        // Transformar dependencias de [{id, codigo, nombre}] a [1, 2, 3]
        return {
          ...data,
          dependencias: Array.isArray(data.dependencias)
            ? data.dependencias.map((dep: any) => dep.id)
            : [],
        };
      } catch (error) {
        throw error;
      }
    },
  };

  return (
    <div className="min-h-screen py-2">
      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={5000}
      />

      <FormBuilder<ModuleRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/search-module"
        successMessages={{
          create: "Modulo registrado exitosamente",
          update: "Modulo actualizado correctamente",
        }}
        onError={(error) => {
          showToast(
            "error",
            "Error",
            error.response?.data?.error ||
              "Ocurrió un error al procesar el formulario",
          );
        }}
        submitButtonText={submitButtonText}
        cancelButtonText="Cancelar"
        editSubmitText="Actualizando modulo..."
        createSubmitText="Registrando modulo..."
      />
    </div>
  );
};

export default ModuleForm;
