import Toast, { useToast } from "../../../../shared/components/common/toast";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { useEffect, useState, useMemo, useRef } from "react";
import { useParams } from "react-router-dom";
import {
  ByIdCategoryApi,
  registerCategoryApi,
  updateCategoryApi,
  productsRcentsApi
} from "../api";
import { categoryRequest, categoryUpdateRequest } from "../types";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { TipoEmpresaApi } from "../../referenciales/api";

type Product = {
  value: number;
  label: string;
};

const CategoryForm: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();
  const { id } = useParams<{ id: string }>();
  
  const [listProduct, setListProduct] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  
  // ✅ CRÍTICO: useRef para evitar múltiples llamadas
  const hasLoadedProducts = useRef(false);
  
  const isEditMode = !!id && !isNaN(Number(id));
  const submitButtonText = isEditMode ? "Actualizar" : "Registrar";

  useEffect(() => {
    // Prevenir múltiples llamadas
    if (hasLoadedProducts.current) return;
    hasLoadedProducts.current = true;

    const fetchProducts = async () => {
      setIsLoadingProducts(true);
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
      } finally {
        setIsLoadingProducts(false);
      }
    };

    fetchProducts();
  }, []); // ✅ Array vacío: solo se ejecuta al montar

  // ✅ MEJORADO: formConfig se actualiza automáticamente con listProduct
  const formConfig: FormBuilderConfig<categoryRequest> = useMemo(
    () => ({
      title: "Registro de Categoria",
      subtitle: "Complete los datos de la nueva categoria",
      editTitle: "Editar Categoria",
      editSubtitle: "Actualiza los datos de la categoria",
      defaultValues: {
        id_producto: 0,
        codigo: "",
        nombre: "",
        descripcion: "",
        is_active: true,
      },
      rows: [
        {
          cols: 2,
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
            {
              type: "select",
              name: "id_producto",
              label: "Producto",
              placeholder: isLoadingProducts 
                ? "Cargando productos..." 
                : "Seleccionar producto...",
              required: "El producto es obligatorio",
              options: listProduct,
              isSearchable: true,
              isClearable: true,
              disabled: isLoadingProducts,
            },
          ],
        },
        {
          cols: 1,
          columns: [
            {
              type: "text",
              name: "nombre",
              label: "Nombre de la categoria",
              placeholder: "Gerenciales / Administrativos...",
              required: "El nombre es obligatorio",
              minLength: 3,
              maxLength: 100,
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
              placeholder: "Descripción detallada de la categoria...",
              required: "La descripción es obligatoria",
              minLength: 10,
              maxLength: 500,
              rows: 4,
            },
          ],
        },
        {
          cols: 3,
          columns: [
            {
              type: "switch",
              name: "is_active",
              label: "Estado",
              activeLabel: "Categoria Activa",
              inactiveLabel: "Categoria Inactiva",
              activeDescription: "Visible para usuarios",
              inactiveDescription: "Oculto",
            },
          ],
        },
      ],
    }),
    [listProduct, isLoadingProducts]
  );

  const formHandlers = {
      onSubmit: async (data: categoryRequest, isEditMode: boolean) => {
        try {
  
          // Guardar o actualizar SIEMPRE
          if (isEditMode) {
            const id = window.location.pathname.split("/").pop();
            
            const { id_producto, nombre, descripcion, is_active } = data
            const updatePayLoad: categoryUpdateRequest = {
              id_producto,
              nombre,
              descripcion,
              is_active
            }

            await updateCategoryApi(parseInt(id!), updatePayLoad);
          } else {
            
            await registerCategoryApi(data);
          }
        
        } catch (error) {
          throw error;
        }
      },
  
      onLoadData: async (id: string | number) => {
        try {
          const result = await ByIdCategoryApi(parseInt(id.toString()));
          
          
          return result[0];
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

      <FormBuilder<categoryRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/search-category"
        successMessages={{
          create: "Categoría registrada exitosamente",
          update: "Categoría actualizada correctamente",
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
        editSubmitText="Actualizando categoría..."
        createSubmitText="Registrando categoría..."
      />
    </div>
  );
};

export default CategoryForm;