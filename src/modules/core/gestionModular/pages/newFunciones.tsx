import { useParams } from "react-router-dom";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import { list } from "../../../../shared/types";
import { useEffect, useMemo, useState } from "react";
//import { productsRcentsApi } from "../../../../api/business/management/productos";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { FuncionRequest } from "../types";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { ByIdFuncionApi, moduleByIdProduct, registerFuncionApi, updateFuncionApi, productsRcentsApi } from "../api";

const FuncionForm: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();
  const { id } = useParams<{ id: string }>();

  const [listProduct, setListProduct] = useState<list[]>([]);
  const [listModule, setListModule] = useState<list[]>([]);

  const isEditMode = !!id && !isNaN(Number(id));
  const submitButtonText = isEditMode ? "Actualizar" : "Registrar";

  // fetch products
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

  // fetch modulos por producto
  const fetchModule = async (id_producto: number) => {
    try {
      const res = await moduleByIdProduct(id_producto);

      if (!Array.isArray(res)) {
        setListModule([]);
        return;
      }

      const arrayJson = res.map((item: any) => ({
        value: item.id,
        label: item.nombre,
      }));

      setListModule(arrayJson);
    } catch (error) {
      setListModule([]);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  //formconfig (formulario)
  const formConfig: FormBuilderConfig<FuncionRequest> = {
    title: "Registro de Funciones",
    subtitle: "Anexe funcionalidades a los modulos de su software",
    editTitle: "Editar Funciones",
    editSubtitle: "Edita el registro de tus funciones",
    defaultValues: {
      id_modulo: 0,
      nombre: "",
      ruta_acceso: "",
      orden_lista: 1,
      is_active: true,
    },
    rows: [
      {
        cols: 2,
        columns: [
          {
            type: "select",
            name: "id_producto",
            label: "producto",
            required: "Debe seleccionar un producto",
            options: listProduct,
            onChange: (value) => {
              if (value) fetchModule(Number(value));
            },
          },
          {
            type: "select",
            name: "id_modulo",
            label: "Modulo",
            required: "Debe seleccionar un Modulo",
            options: listModule,
            isSearchable: true,
            isClearable: true,
          },
        ],
      },
      {
        cols: 3,
        columns: [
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
            type: "number",
            name: "orden_lista",
            label: "Orden Lista",
            placeholder: "1",
            required: "El orden de lista es obligatorio",
            minLength: 1,
            maxLength: 2,
          },
          {
            type: "text",
            name: "ruta_acceso",
            label: "Ruta de Acceso",
            placeholder: "/inventario/movimiento-baja",
            maxLength: 100,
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

  //handlers (operaciones)
  const formHandlers = useMemo(() => ({
      onSubmit: async (data: FuncionRequest, isEditMode: boolean) => {
        if (isEditMode && id) {
          await updateFuncionApi(parseInt(id), data);
        } else {
          await registerFuncionApi(data);
        }
      },
  
      onLoadData: async (id: string | number) => {
        try {
          const result = await ByIdFuncionApi(parseInt(id.toString()));
          fetchModule(result[0].id_producto);
          return result[0];
        } catch (error) {
          throw error;
        }
      },
    }), [id]);
  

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

      <FormBuilder<FuncionRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/search-funciones"
        successMessages={{
          create: "Modulo registrado exitosamente",
          update: "Modulo actualizado correctamente",
        }}
        onError={(error) => {
          showToast(
            "error",
            "Error",
            error.response?.data?.error ||
              "Ocurrió un error al procesar el formulario"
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

export default FuncionForm;
