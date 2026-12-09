import { useParams } from "react-router-dom";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { MesaFormData, MesaRequest } from "../types";
import { useEffect, useMemo, useState } from "react";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { list } from "../../../../shared/types";
import { MesaByIdApi, RegisterMesaApi, UpdateMesaApi } from "../api";
import { EstadoMesaApi } from "../../referenciales/api";
import Toast, { useToast } from "../../../../shared/components/common/toast";

const NewMesaPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [estados, setEstados] = useState<list[]>([]);

  const { toast, showToast, hideToast } = useToast();

  const formConfig: FormBuilderConfig<MesaRequest> = useMemo(
    () => ({
      title: "Registro de Mesas",
      subtitle: "Registra las mesas físicas del negocio",
      editTitle: "Editar Mesa",
      editSubtitle: "Actualiza los datos de la mesa",
      defaultValues: {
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
              required: "Debe anexar el código de la mesa",
            },
            {
              type: "text",
              name: "nombre",
              label: "Nombre",
              required: "Debe anexar el nombre de la mesa",
            },
          ],
        },
        {
          cols: 2,
          columns: [
            {
              type: "select",
              name: "id_estado",
              label: "Estado",
              required: "Debe seleccionar el estado",
              options: estados,
            },
            {
              type: "switch",
              name: "is_active",
              label: "Estado del registro",
              activeLabel: "Mesa activa",
              inactiveLabel: "Mesa inactiva",
            },
          ],
        },
      ],
    }),
    [estados],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        try {
          const payload: MesaRequest = {
            codigo: data.codigo,
            nombre: data.nombre,
            id_estado: Number(data.id_estado),
            is_active: !!data.is_active,
          };

          if (isEditMode && id) {
            await UpdateMesaApi(parseInt(id), payload);
          } else {
            await RegisterMesaApi(payload);
          }
        } catch (error: any) {
          if (!error.response) throw error;

          const errorMsg =
            error.response?.data?.error || "Error al procesar la solicitud";

          showToast("error", "¡Error!", errorMsg);

          throw error;
        }
      },

      onLoadData: async (id: string | number): Promise<MesaFormData> => {
        const res = await MesaByIdApi(parseInt(id.toString()));
        return res.data[0];
      },
    }),
    [id],
  );

  const fetchEstados = async () => {
    try {
      const res = await EstadoMesaApi();

      if (!Array.isArray(res.data)) {
        setEstados([]);
        return;
      }

      const arrayJson = res.data.map((item: any) => ({
        value: item.id,
        label: item.nombre,
      }));

      setEstados(arrayJson);
    } catch (error) {
      setEstados([]);
    }
  };

  useEffect(() => {
    fetchEstados();
  }, []);

  return (
    <>
      <FormBuilder<MesaRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/estructura-fisica"
        successMessages={{
          create: "Mesa registrada exitosamente",
          update: "Mesa actualizada exitosamente",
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

export default NewMesaPage;
