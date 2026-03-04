// src/pages/business/management/products/newProduct.tsx
import React, { useEffect, useRef, useState } from "react";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import Toast, { useToast } from "../../../../shared/components/common/toast";

// APIs
import {
  registerProductApi,
  ByIdProductApi,
  updateProductApi,
} from "../api";

// Types
import { productRequest } from "../types";
import { deleteImageApi, uploadImageApi } from "../../upload/upload";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";

const ProductForm: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();
  const [submitButtonText, setSubmitButtonText] = useState("Registrar");

  //funciones inciiales
  useEffect(() => {
    const pathParts = window.location.pathname.split("/");
    const id = pathParts[pathParts.length - 1];

    if (id && !isNaN(Number(id))) {
    setSubmitButtonText("Actualizar");
  } else {
    setSubmitButtonText("Registrar");
  }

  }, [])

  
  // Guardar la URL original del logo cuando se carga en modo edición
  const originalLogoUrl = useRef<string>("");

  const formConfig: FormBuilderConfig<productRequest> = {
    title: "Registro de Producto",
    subtitle: "Complete los datos del nuevo producto de software",
    editTitle: "Editar Producto",
    editSubtitle: "Actualiza los datos del producto de software",
    defaultValues: {
      codigo: "",
      nombre: "",
      descripcion: "",
      logo: "",
      verssion: "1.0.0",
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
            placeholder: "ECO-001",
            required: "El código es obligatorio",
            minLength: 3,
            maxLength: 12,
            pattern: /^[A-Z0-9-]+$/,
            patternMessage: "Solo mayúsculas, números y guiones",
            disabledOnEdit: true, 
          },
          {
            type: "text",
            name: "verssion",
            label: "Versión",
            placeholder: "1.0.0",
            required: "La versión es obligatoria",
            pattern: /^\d+\.\d+\.\d+$/,
            patternMessage: "Formato inválido (ej: 1.0.0)",
          },
        ],
      },
      {
        cols: 1,
        columns: [
          {
            type: "text",
            name: "nombre",
            label: "Nombre del Producto",
            placeholder: "Enterprise Resource Planning System",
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
            required: "La descripción es obligatoria",
            minLength: 20,
            maxLength: 500,
            rows: 4,
          },
        ],
      },
      {
        cols: 2,
        columns: [
          {
            type: "image",
            name: "logo",
            label: "Logo del Producto",
            maxSize: 8,
            acceptedFormats: ["image/png", "image/jpeg", "image/jpg", "image/webp"],
            showPreview: true,
          },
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
    onSubmit: async (data: productRequest, isEditMode: boolean) => {
      try {
        // Si hay una nueva imagen en base64, procesarla
        if (data.logo && data.logo.startsWith("data:image")) {
          
          // Eliminar imagen anterior si existe (usando la URL original guardada)
          if (isEditMode && originalLogoUrl.current && !originalLogoUrl.current.startsWith("data:image")) {
            // Extraer solo el filename de la URL
            const filename = originalLogoUrl.current.split('/').pop() || '';
            await deleteImageApi(filename);
          }

          // Subir nueva imagen
          const blob = await fetch(data.logo).then(res => res.blob());
          const file = new File([blob], `product_${Date.now()}.png`, { type: blob.type });
          const uploadRes = await uploadImageApi(file);
          data.logo = uploadRes.url;
        }

        // Guardar o actualizar SIEMPRE
        if (isEditMode) {
          const id = window.location.pathname.split("/").pop();
          
          await updateProductApi(parseInt(id!), data);
        } else {
          
          await registerProductApi(data);
        }
      
      } catch (error) {
        throw error;
      }
    },

    onLoadData: async (id: string | number) => {
      try {
        const result = await ByIdProductApi(parseInt(id.toString()));
        
        // Guardar la URL original del logo
        originalLogoUrl.current = result[0].logo || "";
        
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

      <FormBuilder<productRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/search-product"
        successMessages={{
          create: "Producto registrado exitosamente",
          update: "Producto actualizado correctamente",
        }}
        onError={(error) => {
          showToast(
            "error",
            "Error",
            error.response?.data?.error || "Ocurrió un error al procesar el formulario"
          );
        }}
        submitButtonText={submitButtonText}
        cancelButtonText="Cancelar"
        editSubmitText="Actualizando producto..."
        createSubmitText="Registrando producto..."
      />
    </div>
  );
};

export default ProductForm