import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { list } from "../../../../shared/types/index.ts";

import Toast, {
  useToast,
} from "../../../../shared/components/common/toast.tsx";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder.ts";
import { CatalogoFormValues, CatalogoRequest, CatalogoUpdateRequest } from "../type.ts";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder.tsx";
import {
  GetCatalogoByIDApi,
  RegisterCatalogoApi,
  UpdateCatalogoApi,
} from "../api.ts";
import { SedeRecentsApi } from "../../../core/GestionEmpresa/api.ts";

const NewCatalogoPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [sedes, setSedes] = useState<list[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const formConfig: FormBuilderConfig<CatalogoFormValues> = useMemo(
    () => ({
      title: "Registro de Catálogo",
      subtitle: "Configure el catálogo público de la sede",
      tabs: [
        {
          id: "general",
          label: "General",
          description: "Información principal del catálogo",
          rows: [
            {
              cols: 2,
              columns: [
                {
                  type: "select",
                  name: "id_sede",
                  label: "Sede",
                  required: "Debes seleccionar una sede",
                  options: sedes,
                  disabledOnEdit: true,
                  helpText: "No se puede cambiar después de creado el catálogo",
                },
                {
                  type: "text",
                  name: "nombre",
                  label: "Nombre",
                  required: "Debe proporcionar un nombre",
                  placeholder: "Menú principal",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "descripcion",
                  label: "Descripción",
                  placeholder: "Descripción opcional del catálogo",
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
                },
              ],
            },
          ],
        },
      ],
    }),
    [sedes],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        try {
          if (isEditMode && id) {
            const payload: CatalogoUpdateRequest = {
              nombre: String(data.nombre),
              descripcion: String(data.descripcion ?? ""),
              is_active: data.is_active ?? true,
            };
            await UpdateCatalogoApi(parseInt(id), payload);
          } else {
            const payload: CatalogoRequest = {
              id_sede: Number(data.id_sede),
              nombre: String(data.nombre),
              descripcion: String(data.descripcion ?? ""),
            };
            await RegisterCatalogoApi(payload);
          }
        } catch (error: any) {
          const errorMsg =
            error.response?.data?.error ||
            error.response?.data?.detalle ||
            "Error al procesar la solicitud";
          showToast("error", "¡Error!", errorMsg);
          throw error;
        }
      },

      onLoadData: async (id: string | number) => {
        try {
          const data = await GetCatalogoByIDApi(parseInt(id.toString()));
          return data;
        } catch (error) {
          throw error;
        }
      },
    }),
    [id],
  );

  const fetchSedes = async () => {
    try {
      const res = await SedeRecentsApi();

      const sedesMap: list[] = res.map((item: any) => ({
        value: item.id,
        label: item.nombre,
      }));

      setSedes(sedesMap);
    } catch (error) {
      console.error(error);
      setSedes([]);
    }
  };

  useEffect(() => {
    fetchSedes();
  }, []);

  return (
    <>
      <FormBuilder<CatalogoFormValues>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/inventario/search-catalogos"
        successMessages={{
          create: "Catálogo registrado exitosamente",
          update: "Catálogo actualizado exitosamente",
        }}
      />

      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={5000}
      />
    </>
  );
};

export default NewCatalogoPage;
