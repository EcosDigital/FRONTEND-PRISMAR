import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { list } from "../../../../shared/types/index.ts";

import Toast, {
  useToast,
} from "../../../../shared/components/common/toast.tsx";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder.ts";
import { CostosRequest } from "../type.ts";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder.tsx";
import {
  GetCentroCostoByIDApi,
  RegisterCentroCostoApi,
  UpdateCentroCostoApi,
} from "../api.ts";
import { AreaCostoApi, UnidadFuncionalApi } from "../../../core/referenciales/api.ts";

const NewCentroCostoPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [areas, setAreas] = useState<list[]>([]);
  const [unidades, setUnidades] = useState<list[]>([]);
  const [isReady, setIsReady] = useState(false);
  const { toast, showToast, hideToast } = useToast();

  const formConfig: FormBuilderConfig<CostosRequest> = useMemo(
    () => ({
      title: "Registro de Centro de Costo",
      subtitle: "Configure el centro de costo de la organización",
      tabs: [
        {
          id: "general",
          label: "General",
          description: "Información principal del centro de costo",
          rows: [
            {
              cols: 2,
              columns: [
                {
                  type: "text",
                  name: "codigo",
                  label: "Código",
                  required: "Debe proporcionar un código",
                  placeholder: "CC001",
                },
                {
                  type: "text",
                  name: "nombre",
                  label: "Nombre",
                  required: "Debe proporcionar un nombre",
                  placeholder: "Centro de Costo Principal",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "select",
                  name: "id_area",
                  label: "Área",
                  options: areas,
                },
                {
                  type: "select",
                  name: "id_unidad",
                  label: "Unidad Funcional",
                  options: unidades,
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
    [areas, unidades],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        try {
          const payload: CostosRequest = {
            ...data,
            codigo: String(data.codigo),
            id_area: data.id_area ? Number(data.id_area) : null,
            id_unidad: data.id_unidad ? Number(data.id_unidad) : null,
            is_active: data.is_active ?? true,
          };

          if (isEditMode && id) {
            await UpdateCentroCostoApi(parseInt(id), payload);
          } else {
            await RegisterCentroCostoApi(payload);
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
          const data = await GetCentroCostoByIDApi(parseInt(id.toString()));

          // La API retorna un array, extraer el primer elemento
          const item = Array.isArray(data) ? data[0] : data;

          // Normalizar los valores relacionales para que coincidan con los selects
          return {
            ...item,
            id_area: item.id_area ? Number(item.id_area) : null,
            id_unidad: item.id_unidad ? Number(item.id_unidad) : null,
          };
        } catch (error) {
          throw error;
        }
      },
    }),
    [id],
  );

  const fetchAreas = async () => {
    try {
      const res = await AreaCostoApi();
      if (Array.isArray(res?.data)) {
        setAreas(
          res.data.map((item: any) => ({
            value: item.id,
            label: item.nombre,
          })),
        );
      }
    } catch {
      setAreas([]);
    }
  };

  const fetchUnidades = async () => {
    try {
      const res = await UnidadFuncionalApi();
      if (Array.isArray(res?.data)) {
        setUnidades(
          res.data.map((item: any) => ({
            value: item.id,
            label: item.nombre,
          })),
        );
      }
    } catch {
      setUnidades([]);
    }
  };

  // Esperar a que ambas listas estén cargadas antes de renderizar el formulario
  // para garantizar que los selects tengan sus opciones al momento de precargar
  useEffect(() => {
    Promise.all([fetchAreas(), fetchUnidades()]).finally(() => {
      setIsReady(true);
    });
  }, []);

  return (
    <>
      {isReady && (
        <FormBuilder<CostosRequest>
          config={formConfig}
          handlers={formHandlers}
          redirectPath="/costos/search-centros-costo"
          successMessages={{
            create: "Centro de costo registrado exitosamente",
            update: "Centro de costo actualizado exitosamente",
          }}
        />
      )}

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

export default NewCentroCostoPage;