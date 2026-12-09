import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { list } from "../../../../shared/types";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { ComprobanteRequest } from "../type";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import {
  ModuleComprobantesApi,
  TipoOperacionComprobanteApi,
} from "../../referenciales/api";
import { GetComprobantesByIDApi, RegisterComprobanteApi, UpdateComprobanteApi } from "../api";

const NewComprobantePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [modulos, setModulos] = useState<list[]>([]);
  const [tipoOperacion, setTipoOperacion] = useState<list[]>([]);
  const { toast, showToast, hideToast } = useToast();

  const handleModule = useCallback(
    async (value: any, formMethods: any = null) => {
      if (!value) return;
      try {
        const res = await TipoOperacionComprobanteApi(Number(value));
        if (Array.isArray(res.data)) {
          const arrayJson = res.data.map((item: any) => ({
            value: item.id,
            label: item.nombre,
          }));
          setTipoOperacion(arrayJson);
        }
      } catch (error) {
        setTipoOperacion([]);
      }
      // Solo limpiar operacion si hay formMethods (modo interactivo)
      if (formMethods) {
        formMethods.setValue("id_operacion", "");
      }
    },
    [],
  );

  const formConfig: FormBuilderConfig<ComprobanteRequest> = useMemo(
    () => ({
      title: "Registro de Comprobantes",
      subtitle: "Parametrize los documentos de movimiento",
      tabs: [
        {
          id: "general",
          label: "General",
          description: "Encabezado del movimiento contable",
          rows: [
            {
              cols: 3,
              columns: [
                {
                  type: "select",
                  name: "id_modulo",
                  label: "Modulo",
                  required: "Debes seleccionar un modulo",
                  options: modulos,
                  onSelect: handleModule,
                },
                {
                  type: "select",
                  name: "id_tipo_operacion",
                  label: "Tipo Operacion",
                  required: "Debes seleccionar el tipo operacion",
                  options: tipoOperacion,
                },
                {
                  type: "text",
                  name: "prefijo",
                  label: "Prefijo",
                  required: "Debe proporcionar un prefijo",
                  placeholder: "EM",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "nombre",
                  label: "Noombre Comprobante",
                  required: "Debe proporcionar un nombre de comprobante",
                  placeholder: "Entrada de Mercancias",
                },
              ],
            },
            {
              cols: 3,
              columns: [
                {
                  type: "number",
                  name: "consecutivo_inicio",
                  label: "Consecutivo Inicial",
                  required: "Debe adicionar un consecutivo inicial",
                  placeholder: "000001",
                },
                {
                  type: "number",
                  name: "consecutivo_actual",
                  label: "Consecutivo Actual",
                  disabled: true,
                },
                {
                  type: "number",
                  name: "consecutivo_final",
                  label: "Consecutivo Final",
                  required: "Debe adicionar un consecutivo final",
                  placeholder: "999999999",
                },
              ],
            },
            {
              cols: 3,
              columns: [
                {
                  type: "date",
                  name: "fecha_inicio",
                  label: "Fecha Inicial",
                  required: "Debe proporcionar una fecha de arranque",
                },
                {
                  type: "date",
                  name: "fecha_final",
                  label: "Fecha Final",
                  required: "Debe proporcionar una fecha de finalizacion",
                },
                {
                  type: "checkbox",
                  name: "permite_anulacion",
                  label: "Permite Anular",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "token",
                  label: "Token",
                  placeholder: "",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "resolucion",
                  label: "Resolucion",
                  placeholder: "",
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
                  activeLabel: "Registro Activo",
                  inactiveLabel: "Registro Inactivo",
                },
              ],
            },
          ],
        },
      ],
    }),
    [modulos, tipoOperacion],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        // Transformar datos del frontend al formato TerceroRequest

        try {
          const payload = {
            ...data,
            id_modulo: Number(data.id_modulo),
            id_tipo_operacion: Number(data.id_tipo_operacion),
            permite_anular: data.permite_anulacion ?? false,
            token: String(data.token)
          };

          if (isEditMode && id) {
            await UpdateComprobanteApi(parseInt(id), payload);
          } else {
            await RegisterComprobanteApi(payload);
          }
        } catch (error: any) {
           const errorMsg =
            error.response?.data?.error ||
            error.response?.data?.detalle ||
            "Error al procesar la solicitud";

          showToast("error", "¡Error!", errorMsg);
          throw error; // Re-lanzar el error para que FormBuilder lo maneje
        }
      },

      onLoadData: async (id: string | number) => {
        try {
          const data  = await GetComprobantesByIDApi(parseInt(id.toString()))
          await handleModule(data[0].id_modulo)
          return data[0]
        } catch (error) {
          throw error;
        }
      },
    }),
    [id],
  );

  //fetch funcions
  const fetchModulosComprobantes = async () => {
    try {
      const res = await ModuleComprobantesApi();

      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id_ref,
          label: item.nombre,
        }));

        setModulos(arrayJson);
      }
    } catch (error) {
      setModulos([]);
    }
  };

  useEffect(() => {
    fetchModulosComprobantes();
  }, []);

  return (
    <>
      <FormBuilder<ComprobanteRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/search-comprobantes "
        successMessages={{
          create: "Comprobante registrado exitosamente",
          update: "Comprobante actualizado exitosamente",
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

export default NewComprobantePage;
