import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { list } from "../../../../shared/types/index.ts";

import Toast, {
  useToast,
} from "../../../../shared/components/common/toast.tsx";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder.ts";
import { BodegaRequest } from "../type.ts";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder.tsx";
import { TipoBodegaApi } from "../../../core/referenciales/api.ts";
import {
  GetBodegaByIDApi,
  RegisterBodegaApi,
  UpdateBodegaApi,
} from "../api.ts";
import { SedeRecentsApi } from "../../../core/GestionEmpresa/api.ts";

const NewBodegaPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [tiposBodega, setTiposBodega] = useState<list[]>([]);
  const [sedes, setSedes] = useState<list[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const formConfig: FormBuilderConfig<BodegaRequest> = useMemo(
    () => ({
      title: "Registro de Bodega",
      subtitle: "Configure el almacén o punto de stock",
      tabs: [
        {
          id: "general",
          label: "General",
          description: "Información principal de la bodega",
          rows: [
            {
              cols: 4,
              columns: [
                {
                  type: "select",
                  name: "id_sede",
                  label: "Sede",
                  required: "Debes seleccionar un tipo de bodega",
                  options: sedes,
                },
                {
                  type: "select",
                  name: "id_tipo_bodega",
                  label: "Tipo de Bodega",
                  required: "Debes seleccionar un tipo de bodega",
                  options: tiposBodega,
                },
                {
                  type: "text",
                  name: "codigo",
                  label: "Código",
                  required: "Debe proporcionar un código",
                  placeholder: "B001",
                },
                {
                  type: "text",
                  name: "nombre",
                  label: "Nombre",
                  required: "Debe proporcionar un nombre",
                  placeholder: "Bodega Principal",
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
                  placeholder: "Descripción opcional de la bodega",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "number",
                  name: "stock_minimo_global",
                  label: "Stock Mínimo Global",
                  placeholder: "0",
                },
                {
                  type: "number",
                  name: "stock_maximo_global",
                  label: "Stock Máximo Global",
                  placeholder: "0",
                },
              ],
            },
            {
              cols: 4,
              columns: [
                {
                  type: "checkbox",
                  name: "is_central",
                  label: "es central",
                },
                {
                  type: "checkbox",
                  name: "permite_ventas",
                  label: "Permite Ventas",
                },
                {
                  type: "checkbox",
                  name: "alerta_stock",
                  label: "Alerta Stock",
                },
                {
                  type: "checkbox",
                  name: "aplica_mov_contable",
                  label: "Movimientos Contables",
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
    [tiposBodega, sedes],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        try {
          const payload: BodegaRequest = {
            ...data,
            codigo: String(data.codigo),
            id_tipo_bodega: Number(data.id_tipo_bodega),
            stock_minimo_global: Number(data.stock_minimo_global ?? 0),
            stock_maximo_global: Number(data.stock_maximo_global ?? 0),
            is_central: data.is_central ?? false,
            permite_ventas: data.permite_ventas ?? false,
            alerta_stock: data.alerta_stock ?? false,
            aplica_mov_contable: data.aplica_mov_contable ?? false,
            is_active: data.is_active ?? true,
          };

          if (isEditMode && id) {
            await UpdateBodegaApi(parseInt(id), payload);
          } else {
            await RegisterBodegaApi(payload);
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
          const data = await GetBodegaByIDApi(parseInt(id.toString()));
          return data;
        } catch (error) {
          throw error;
        }
      },
    }),
    [id],
  );

  const fetchTiposBodega = async () => {
    try {
      const res = await TipoBodegaApi();
      if (Array.isArray(res?.data)) {
        setTiposBodega(
          res.data.map((item: any) => ({
            value: item.id,
            label: item.nombre,
          })),
        );
      }
    } catch {
      setTiposBodega([]);
    }
  };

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
    fetchTiposBodega();
    fetchSedes();
  }, []);

  return (
    <>
      <FormBuilder<BodegaRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/inventario/search-bodegas"
        successMessages={{
          create: "Bodega registrada exitosamente",
          update: "Bodega actualizada exitosamente",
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

export default NewBodegaPage;
