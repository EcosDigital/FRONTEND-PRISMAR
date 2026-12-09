import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { list } from "../../../../shared/types";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import {
  DepartamentosApi,
  MunicipiosApi,
  PaisesApi,
  TipoSedeApi,
  ZonasRuralesApi,
} from "../../referenciales/api";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { SedeRequest } from "../types";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import {
  EmpresaRecentsApi,
  RegisterSedeApi,
  SedeByIDApi,
  UpdateSedeApi,
  UploadSedeImagenApi,
} from "../api";
import SedeHorariosPanel from "../components/SedeHorariosPanel";

const NewSedePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [empresas, setEmpresas] = useState<list[]>([]);
  const [tipoSedes, setTipoSedes] = useState<list[]>([]);
  const [paises, setPaises] = useState<list[]>([]);
  const [departamentos, setDepartamentos] = useState<list[]>([]);
  const [municipios, setMunicipios] = useState<list[]>([]);
  const [zonRural, setZonaRural] = useState<list[]>([]);

  const { toast, showToast, hideToast } = useToast();

  const handleDepartamentoChange = useCallback(
    async (value: any, formMethods: any = null) => {
      if (!value) return;

      try {
        const res = await MunicipiosApi(Number(value));
        if (Array.isArray(res.data)) {
          const arrayJson = res.data.map((item: any) => ({
            value: item.id,
            label: item.nombre_municipio,
          }));
          setMunicipios(arrayJson);
        }
      } catch (error) {
        setMunicipios([]);
      }

      // Solo limpiar municipio si hay formMethods (modo interactivo)
      if (formMethods) {
        formMethods.setValue("id_ciudad", "");
      }
    },
    [],
  );

  const formConfig: FormBuilderConfig<SedeRequest> = useMemo(
    () => ({
      title: "Registro de Sede",
      subtitle: "Complete la informacion de la sede o sucursal",
      tabs: [
        {
          id: "general",
          label: "Informacion General",
          description: "Informacion Basica",
          rows: [
            {
              cols: 3,
              columns: [
                {
                  type: "text",
                  name: "codigo",
                  label: "Codigo",
                  required: "Debe agregar un codigo",
                },
              ],
            },
            {
              cols: 3,
              columns: [
                {
                  type: "select",
                  name: "id_empresa",
                  label: "Empresa",
                  required: "Debe seleccionar la empresa",
                  options: empresas,
                },
                {
                  type: "text",
                  name: "nombre",
                  label: "Nombre",
                  required: "Debe agregar un nombre",
                },
                {
                  type: "select",
                  name: "id_tipo_sede",
                  label: "Tipo",
                  options: tipoSedes,
                  required: "Debe seleccionar el tipo de sede",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "direccion",
                  label: "Direccion",
                  required: "Debe agregar una direccion",
                },
              ],
            },
            {
              cols: 4,
              columns: [
                {
                  type: "select",
                  name: "id_pais",
                  label: "Pais",
                  options: paises,
                  required: "Seleccione una zona",
                },
                {
                  type: "select",
                  name: "id_departamento",
                  label: "Departamento",
                  options: departamentos,
                  onSelect: handleDepartamentoChange,
                  required: "Seleccione un departamento",
                  isSearchable: true,
                },
                {
                  type: "select",
                  name: "id_ciudad",
                  label: "Municipio",
                  options: municipios,
                  required: "Seleccione una ciudad",
                  isSearchable: true,
                },
                {
                  type: "select",
                  name: "id_zona",
                  label: "zona",
                  options: zonRural,
                  required: "Seleccione una zona rural",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "number",
                  name: "telefono",
                  label: "Teléfono",
                  required: "Debes anexar el contacto",
                },
                {
                  type: "number",
                  name: "telefono_2",
                  label: "Teléfono aux.",
                },
              ],
            },
            {
              cols: 3,
              columns: [
                {
                  type: "text",
                  name: "email",
                  label: "Email",
                  placeholder: "example@ecosis.com",
                  minLength: 8,
                  maxLength: 60,
                  required: "Debes anexar un email",
                },
                {
                  type: "text",
                  name: "fax",
                  label: "Fax",
                },
                {
                  type: "text",
                  name: "pagina_web",
                  label: "Página Web",
                  placeholder: "www.ecosistemas.com",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "text",
                  name: "responsable",
                  label: "Responsable",
                },
                {
                  type: "text",
                  name: "cargo_responsable",
                  label: "Cargo Responsable",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "image",
                  name: "imagen_url",
                  label: "Imagen / logo de la sede",
                  maxSize: 5,
                  acceptedFormats: ["image/png", "image/jpeg", "image/jpg"],
                  showPreview: true,
                  helpText: "JPG o PNG, máx. 5MB",
                },
                {
                  type: "switch",
                  name: "estado",
                  label: "Estado",
                  activeLabel: "Registro Activo",
                  inactiveLabel: "Registro Inactivo",
                },
              ],
            },
          ],
        },
        {
          id: "ubicacion",
          label: "Ubicación",
          description: "Coordenadas de la sede para mostrarla en el mapa",
          rows: [
            {
              cols: 2,
              columns: [
                {
                  type: "number",
                  name: "geolocalizacion_lat",
                  label: "Latitud",
                  placeholder: "6.2442",
                  step: 0.0000001,
                },
                {
                  type: "number",
                  name: "geolocalizacion_lon",
                  label: "Longitud",
                  placeholder: "-75.5812",
                  step: 0.0000001,
                },
              ],
            },
          ],
        },
        {
          id: "horarios",
          label: "Horarios",
          description: "Días y horas de atención. Cada día se guarda por separado.",
          rows: [],
          customContent: <SedeHorariosPanel idSede={id ? parseInt(id) : undefined} />,
        },
      ],
    }),
    [empresas, tipoSedes, paises, departamentos, municipios, zonRural, id],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        // La imagen no viaja en el payload de la sede — el backend la maneja
        // por un endpoint dedicado, así que se saca y se sube aparte.
        const imagenSeleccionada =
          data.imagen_url instanceof File ? data.imagen_url : null;

        try {
          const payload = {
            ...data,
            codigo: String(data.codigo),
            nombre: String(data.nombre),
            direccion: String(data.direccion),
            telefono: String(data.telefono),
            telefono_2: String(data.telefono_2),
            fax: String(data.fax)
          }
          delete (payload as any).imagen_url;

          let sedeId: number;

          if (isEditMode && id) {
            sedeId = parseInt(id);
            await UpdateSedeApi(sedeId, payload);
          } else {
            const res = await RegisterSedeApi(payload);
            sedeId = res.id;
          }

          if (imagenSeleccionada) {
            try {
              await UploadSedeImagenApi(sedeId, imagenSeleccionada);
            } catch {
              showToast(
                "error",
                "Sede guardada",
                "No se pudo subir la imagen, intenta subirla de nuevo editando la sede",
              );
            }
          }
        } catch (error: any) {
          // Capturar error del backend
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
          const data = await SedeByIDApi(parseInt(id.toString()));
          return data[0];
        } catch (error) {
          throw error;
        }
      },
    }),
    [id],
  );

  const fetchEmpresaAll = async () => {
    try {
      const res = await EmpresaRecentsApi();

      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.razon_social,
        }));

        setEmpresas(arrayJson);
      }
    } catch (error) {
      setEmpresas([]);
    }
  };

  const fetchTipoSede = async () => {
    try {
      const res = await TipoSedeApi();

      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));

        setTipoSedes(arrayJson);
      }
    } catch (error) {
      setTipoSedes([]);
    }
  };

  const fetchPaises = async () => {
    try {
      const res = await PaisesApi();

      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));

        setPaises(arrayJson);
      }
    } catch (error) {
      setPaises([]);
    }
  };

  const fetchDepartamentos = async () => {
    try {
      const res = await DepartamentosApi();

      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setDepartamentos(arrayJson);
      }
    } catch (error) {
      setDepartamentos([]);
    }
  };

  const fetchZonasRurales = async () => {
    try {
      const res = await ZonasRuralesApi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setZonaRural(arrayJson);
      }
    } catch (error) {
      setZonaRural([]);
    }
  };

  useEffect(() => {
    fetchEmpresaAll();
    fetchTipoSede();
    fetchPaises();
    fetchDepartamentos();
    fetchZonasRurales();
  }, []);

  return (
    <>
      <FormBuilder<SedeRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/search-sedes"
        successMessages={{
          create: " Registro exitoso!",
          update: "Registro actualizado exitosamente",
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

export default NewSedePage;
