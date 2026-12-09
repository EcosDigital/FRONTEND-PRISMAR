import { useCallback, useEffect, useMemo, useState } from "react";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { EmpresaRequest } from "../types";
import { list } from "../../../../shared/types";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { useParams } from "react-router-dom";
import {
  ActividadesEconomicasApi,
  DepartamentosApi,
  MunicipiosApi,
  PaisesApi,
  RegimenDianAPi,
  TipoContribuyenteAPi,
  TipoDocumentApi,
  TipoEmpresaApi,
} from "../../referenciales/api";
import { NaturalezaEmpresaApi } from "../../referenciales/api";
import { EmpresaByIDApi, RegisterEmpresaApi, UpdateEmpresaApi, UploadImageApi } from "../api";
import Toast, { useToast } from "../../../../shared/components/common/toast";

const NewEmpresaPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [tipoEmpresa, setTipoEmpresa] = useState<list[]>([]);
  const [paises, setPaises] = useState<list[]>([]);
  const [departamentos, setDepartamentos] = useState<list[]>([]);
  const [municipios, setMunicipios] = useState<list[]>([]);
  const [naturaleza, setNaturaleza] = useState<list[]>([]);
  const [listActividadesEconomicas, setActividadesEconomicas] = useState<
    list[]
  >([]);
  const [tipoContribuyente, setTipoContribuyente] = useState<list[]>([]);
  const [regimenTributario, setRegimenTributario] = useState<list[]>([]);
  const [tipoIdentificacion, setTipoIdentificacion] = useState<list[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);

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

  const formConfig: FormBuilderConfig<EmpresaRequest> = useMemo(
    () => ({
      title: "Registro de Empresa",
      subtitle: "Gestione sus empresas desde un un mismo entorno",
      tabs: [
        {
          id: "general",
          label: "Informacion General",
          description: "Informacion basica",
          rows: [
            {
              cols: 3,
              columns: [
                {
                  type: "select",
                  name: "id_tipo_empresa",
                  label: "Tipo Empresa",
                  required: "Debes seleccionar el tipo de empresa",
                  options: tipoEmpresa,
                },
                {
                  type: "number",
                  name: "nit",
                  label: "Nit",
                  required: "El NIT es obligatorio",
                  min: 5,
                  placeholder: "77777",
                },
                {
                  type: "char",
                  name: "dv",
                  label: "DV",
                  length: 1,
                  charType: "numeric",
                  required: "El DV es obligatorio",
                  helpText: "(0-9)",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "razon_social",
                  label: "Razón Social",
                  required: "La razón social es obligatoria",
                  minLength: 3,
                  maxLength: 100,
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "descripcion",
                  label: "Descripcion",
                  maxLength: 100,
                },
              ],
            },
            {
              cols: 3,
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
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "text",
                  name: "telefono",
                  label: "Teléfono",
                  required: "Debes anexar el contacto",
                },
                {
                  type: "text",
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
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "direccion",
                  label: "Dirección",
                  placeholder: "Cra 2 # 3ba",
                  minLength: 5,
                  maxLength: 150,
                  required: "Debe anexar una dirección",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "checkbox",
                  name: "usa_sedes",
                  label: "Usa sedes ?",
                },
                {
                  type: "number",
                  name: "numero_sedes",
                  label: "N Sedes",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "image",
                  name: "logo_url",
                  label: "Logo",
                  onUpload: (filename: any) => {
                    setLogoFile(filename);
                  },
                },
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
        {
          id: "tributario",
          label: "Informacion Tributaria",
          description: "Completa los datos tributarios",
          rows: [
            {
              cols: 4,
              columns: [
                {
                  type: "select",
                  name: "id_naturaleza",
                  label: "Naturaleza",
                  required: "Debes seleccionar la naturaleza",
                  options: naturaleza,
                },
                {
                  type: "select",
                  isSearchable: true,
                  name: "id_actividad_economica",
                  label: "Actividad Economica",
                  required: "Debes seleccionar una actividad",
                  options: listActividadesEconomicas,
                },
                {
                  type: "select",
                  name: "id_tipo_contribuyente",
                  label: "Tipo contribuyente",
                  required: "Debe seleccionar el tipo contribuyente",
                  options: tipoContribuyente,
                },
                {
                  type: "select",
                  name: "id_regimen_tributario",
                  label: "Regimen",
                  required: "Debe seleccionar regimen",
                  options: regimenTributario,
                },
              ],
            },
            {
              cols: 3,
              columns: [
                {
                  type: "select",
                  name: "id_tipo_doc_representante",
                  label: "Tipo Documento Representante",
                  required: "Debes seleccionar el tipo documento",
                  options: tipoIdentificacion,
                },
                {
                  type: "number",
                  name: "numero_documento",
                  label: "Número Documento",
                  required: "El número de documento es obligatorio",
                  placeholder: "77777",
                },
                {
                  type: "text",
                  name: "representante_legal",
                  label: "Representante Legal",
                  required: "El representante es obligatorio",
                  minLength: 2,
                  maxLength: 35,
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "codigo_licencia",
                  label: "Codigo Licencia",
                },
              ],
            },
          ],
        },
        {
          id: "integracion_ia",
          label: "Integración IA",
          description:
            "Configuración opcional del asistente de IA para esta empresa",
          rows: [
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "ia_endpoint",
                  label: "Endpoint del API de IA",
                  placeholder: "https://ia.ecosistemasdigital.com",
                  helpText: "Opcional. Dirección del servicio de IA que atenderá el chat de esta empresa.",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "password",
                  name: "ia_token",
                  label: "Token del API de IA",
                  helpText: "Opcional. Se usa para autenticar las solicitudes al servicio de IA.",
                },
              ],
            },
          ],
        },
      ],
    }),
    [
      tipoEmpresa,
      paises,
      departamentos,
      municipios,
      handleDepartamentoChange,
      naturaleza,
      listActividadesEconomicas,
      tipoContribuyente,
      regimenTributario,
      tipoIdentificacion,
    ],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        try {
          let logoUrl = data.logo_url || "";

          if (!isEditMode && logoFile instanceof File) {
            logoUrl = await UploadImageApi(logoFile);
          }

          const payload = {
            ...data,
            nit: String(data.nit),
            dv: String(data.dv),
            telefono: String(data.telefono),
            telefono_2: String(data.telefono_2),
            fax: String(data.fax),
            logo_url: logoUrl,
            numero_documento: String(data.numero_documento),
            id_zona: 1,
            ia_endpoint: data.ia_endpoint ? String(data.ia_endpoint) : '',
            ia_token: data.ia_token ? String(data.ia_token) : '',
          };

          if (isEditMode && id) {
            await UpdateEmpresaApi(parseInt(id), payload)
          } else {
            await RegisterEmpresaApi(payload);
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
          const data = await EmpresaByIDApi(parseInt(id.toString()));
          
          return data.data[0];
        } catch (error) {
          throw error;
        }
      },
    }),
    [id, logoFile],
  );

  const fetchTipoEmpresa = async () => {
    try {
      const res = await TipoEmpresaApi();

      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));

        setTipoEmpresa(arrayJson);
      }
    } catch (error) {
      setTipoEmpresa([]);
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

  const fetchNaturalezaEmpresa = async () => {
    try {
      const res = await NaturalezaEmpresaApi();

      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setNaturaleza(arrayJson);
      }
    } catch (error) {
      setNaturaleza([]);
    }
  };

  const fetchActividadesEconmicas = async () => {
    try {
      const res = await ActividadesEconomicasApi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.codigo + " - " + item.nombre,
        }));
        setActividadesEconomicas(arrayJson);
      }
    } catch (error) {
      setActividadesEconomicas([]);
    }
  };

  const fetchTipoContribuyente = async () => {
    try {
      const res = await TipoContribuyenteAPi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setTipoContribuyente(arrayJson);
      }
    } catch (error) {
      setTipoContribuyente([]);
    }
  };

  const fetchRegimenDian = async () => {
    try {
      const res = await RegimenDianAPi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setRegimenTributario(arrayJson);
      }
    } catch (error) {
      setRegimenTributario([]);
    }
  };

  const fetchTipoIdentificacion = async () => {
    try {
      const res = await TipoDocumentApi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setTipoIdentificacion(arrayJson);
      }
    } catch (error) {
      setTipoIdentificacion([]);
    }
  };

  useEffect(() => {
    fetchTipoEmpresa();
    fetchPaises();
    fetchDepartamentos();
    fetchNaturalezaEmpresa();
    fetchActividadesEconmicas();
    fetchTipoContribuyente();
    fetchRegimenDian();
    fetchTipoIdentificacion();
  }, []);

  return (
    <>
      <FormBuilder<EmpresaRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/search-company"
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

export default NewEmpresaPage;
