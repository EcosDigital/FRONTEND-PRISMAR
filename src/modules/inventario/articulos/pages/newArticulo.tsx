import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { list } from "../../../../shared/types";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { ArticuloRequest } from "../type";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import {
  GetArticuloByIDApi,
  GruposArticuloApi,
  PresentacionesApi,
  RegisterArticuloApi,
  UnidadesMedidaApi,
  UpdateArticuloApi,
  UploadArticuloImagenApi,
} from "../api";

// ID del grupo Medicamentos según la migración (codigo = '001')
const ID_GRUPO_MEDICAMENTOS = 1;

const NewArticuloPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [grupos, setGrupos] = useState<list[]>([]);
  const [unidades, setUnidades] = useState<list[]>([]);
  const [presentaciones, setPresentaciones] = useState<list[]>([]);
  const [esMedicamento, setEsMedicamento] = useState(false);
  const { toast, showToast, hideToast } = useToast();

  // Detecta si el grupo seleccionado es Medicamentos para mostrar
  // el campo id_forma_farmaceutica exclusivo de ese grupo
  const handleGrupoChange = useCallback(
    (value: any, formMethods: any = null) => {
      setEsMedicamento(Number(value) === ID_GRUPO_MEDICAMENTOS);
      if (formMethods) {
        formMethods.setValue("id_forma_farmaceutica", null);
      }
    },
    [],
  );

  const formConfig: FormBuilderConfig<ArticuloRequest> = useMemo(
    () => ({
      title: "Registro de Artículo",
      subtitle: "Define el producto o insumo del inventario",
      tabs: [
        {
          id: "general",
          label: "General",
          description: "Identificación y clasificación del artículo",
          rows: [
            {
              cols: 3,
              columns: [
                {
                  type: "text",
                  name: "codigo",
                  label: "Código",
                  required: "Debe proporcionar un código",
                  placeholder: "ART-001",
                },
                {
                  type: "select",
                  name: "id_tipo_articulo",
                  label: "Grupo / Tipo",
                  required: "Debes seleccionar un grupo",
                  options: grupos,
                  onSelect: handleGrupoChange,
                },
                {
                  type: "select",
                  name: "id_unidad_medida",
                  label: "Unidad de Medida",
                  required: "Debes seleccionar una unidad de medida",
                  options: unidades,
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "nombre",
                  label: "Nombre del Artículo",
                  required: "Debe proporcionar un nombre",
                  placeholder: "Ej: Lomo de res, Acetaminofén 500mg, Puntilla 2'...",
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
                  placeholder: "Descripción opcional del artículo",
                },
              ],
            },
            {
              cols: esMedicamento ? 2 : 3,
              columns: [
                {
                  type: "select",
                  name: "id_presentacion",
                  label: "Presentación",
                  options: presentaciones,
                },
                ...(esMedicamento
                  ? [
                      {
                        type: "select" as const,
                        name: "id_forma_farmaceutica" as const,
                        label: "Forma Farmacéutica",
                        options: [], // TODO: cargar ref_forma_farmaceutica cuando se tenga datos
                      },
                    ]
                  : []),
                {
                  type: "number" as const,
                  name: "factor_unidad_base" as const,
                  label: "Factor de Conversión",
                  placeholder: "1",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "image",
                  name: "imagen_url",
                  label: "Imagen del artículo",
                  maxSize: 5,
                  acceptedFormats: ["image/png", "image/jpeg", "image/jpg"],
                  showPreview: true,
                  helpText: "JPG o PNG, máx. 5MB",
                },
                {
                  type: "switch",
                  name: "is_active",
                  label: "Estado",
                  activeLabel: "Artículo Activo",
                  inactiveLabel: "Artículo Inactivo",
                },
              ],
            },
          ],
        },
      ],
    }),
    [grupos, unidades, presentaciones, esMedicamento],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        // La imagen no viaja en el payload del artículo — el backend la maneja
        // por un endpoint dedicado (POST /inventario/articulos/:id/imagen),
        // así que se saca del payload y se sube aparte, después de crear/
        // actualizar el artículo.
        const imagenSeleccionada =
          data.imagen_url instanceof File ? data.imagen_url : null;

        try {
          const payload: ArticuloRequest = {
            ...data,
            codigo: String(data.codigo),
            id_tipo_articulo:     Number(data.id_tipo_articulo),
            id_unidad_medida:     Number(data.id_unidad_medida),
            id_presentacion:      data.id_presentacion ? Number(data.id_presentacion) : undefined,
            id_forma_farmaceutica: data.id_forma_farmaceutica
              ? Number(data.id_forma_farmaceutica)
              : undefined,
            factor_unidad_base:   Number(data.factor_unidad_base ?? 1) || 1,
            is_active:            data.is_active ?? true,
          };
          delete (payload as any).imagen_url;

          let articuloId: number;

          if (isEditMode && id) {
            articuloId = parseInt(id);
            await UpdateArticuloApi(articuloId, payload);
          } else {
            const res = await RegisterArticuloApi(payload);
            articuloId = res.id;
          }

          if (imagenSeleccionada) {
            try {
              await UploadArticuloImagenApi(articuloId, imagenSeleccionada);
            } catch {
              // El artículo ya quedó guardado — la imagen es lo único que falló.
              showToast(
                "error",
                "Artículo guardado",
                "No se pudo subir la imagen, intenta subirla de nuevo editando el artículo",
              );
            }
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
          const data = await GetArticuloByIDApi(parseInt(id.toString()));
          // Si el artículo cargado es medicamento, mostrar el campo farmacéutico
          setEsMedicamento(data.id_tipo_articulo === ID_GRUPO_MEDICAMENTOS);
          return data;
        } catch (error) {
          throw error;
        }
      },
    }),
    [id],
  );

  const fetchGrupoArticulos = async () => {
      try {
        const res = await GruposArticuloApi();
        if (Array.isArray(res?.data)) {
          setGrupos(
            res.data.map((item: any) => ({
              value: item.id,
              label: item.nombre,
            })),
          );
        }
      } catch {
        setGrupos([]);
      }
    };

  const fetchUnidadesMedida = async () => {
      try {
        const res = await UnidadesMedidaApi();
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

  const fetchPresentaciones = async () => {
    try {
        const res = await PresentacionesApi();
        if (Array.isArray(res?.data)) {
          setPresentaciones(
            res.data.map((item: any) => ({
              value: item.id,
              label: item.nombre,
            })),
          );
        }
      } catch {
        setPresentaciones([]);
      }
  }

  useEffect(() => {
    fetchUnidadesMedida();
    fetchGrupoArticulos();
    fetchPresentaciones();
  }, []);

  return (
    <>
      <FormBuilder<ArticuloRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/inventario/search-articulos"
        successMessages={{
          create: "Artículo registrado exitosamente",
          update: "Artículo actualizado exitosamente",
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

export default NewArticuloPage;