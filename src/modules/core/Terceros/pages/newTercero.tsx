// newTercero.tsx - Solución completa con re-validación automática

import { useEffect, useMemo, useState, useCallback } from "react";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { TerceroRequest } from "../types";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { useParams } from "react-router-dom";
import { list } from "../../../../shared/types";
import {
  ActividadesEconomicasApi,
  AmbitoApi,
  CentralizacionApi,
  ClaseTerceroAPi,
  DepartamentosApi,
  GenerosApi,
  MunicipiosApi,
  RegimenDianAPi,
  RegimenIvaAPi,
  ResponsabilidadesApi,
  TipoContribuyenteAPi,
  TipoDocumentApi,
  TipoPersonaApi,
  ZonasRuralesApi,
} from "../../referenciales/api";
import { registerTerceroApi, TerceroByIDApi, UpdateTerceroApi } from "../api";

const NewTerceroPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [tipoPersona, setTipoPersona] = useState<list[]>([]);
  const [tipoIdentificacion, setTipoIdentificacion] = useState<list[]>([]);
  const [generos, setGeneros] = useState<list[]>([]);
  const [departamentos, setDepartamentos] = useState<list[]>([]);
  const [municipios, setMunicipios] = useState<list[]>([]);
  const [zonRural, setZonaRural] = useState<list[]>([]);
  const [listActividadesEconomicas, setActividadesEconomicas] = useState<
    list[]
  >([]);
  const [listAmbitos, SetAmbitos] = useState<list[]>([]);
  const [listCentralizacions, SetlistCentralizacions] = useState<list[]>([]);
  const [listResponsabilidades, SetlistResponsabilidades] = useState<list[]>(
    [],
  );
  const [listTipoContribuyente, SetlistTipoContribuyente] = useState<list[]>(
    [],
  );
  const [listRegimenIva, SetlistRegimenIva] = useState<list[]>([]);
  const [listRegimenDian, SetlistRegimenDian] = useState<list[]>([]);
  const [listClases, setListClases] = useState<list[]>([]);

  //  Callback para manejar cambio de tipo persona
  const handleTipoPersonaChange = useCallback(
    async (value: any, formMethods: any = null) => {
      if (!value) return;

      const tipoId = Number(value);

      // Cargar tipos de documento según tipo de persona
      try {
        const res = await TipoDocumentApi();
        if (Array.isArray(res?.data)) {
          const arrayJson = res.data
            .map((item: any) => ({
              value: item.id,
              label: item.nombre,
            }))
            .filter((item) =>
              tipoId === 1 ? item.value !== 5 : item.value === 5,
            );
          setTipoIdentificacion(arrayJson);
        }
      } catch (error) {
        setTipoIdentificacion([]);
      }

      // Si no hay formMethods, solo cargamos las listas (modo carga inicial)
      if (!formMethods) return;

      const touchedFields = formMethods.formState.touchedFields;
      const wasSubmitted = formMethods.formState.isSubmitted;

      if (tipoId === 1) {
        // Persona Natural - Limpiar campos jurídicos
        formMethods.setValue("razon_social", "", { shouldValidate: false });
        formMethods.setValue("representante_legal", "", {
          shouldValidate: false,
        });

        // Limpiar errores SIEMPRE (sin importar si fueron tocados)
        formMethods.clearErrors("razon_social");
        formMethods.clearErrors("representante_legal");
        formMethods.clearErrors("dv");

        formMethods.setValue("dv", "0", {
          shouldValidate: false,
          shouldDirty: false,
          shouldTouch: false,
        });

        // Solo re-validar campos naturales si ya fueron tocados o si se intentó enviar
        if (
          wasSubmitted ||
          touchedFields.primer_nombre ||
          touchedFields.primer_apellido
        ) {
          setTimeout(() => {
            const fieldsToValidate = [];
            if (touchedFields.primer_nombre || wasSubmitted)
              fieldsToValidate.push("primer_nombre");
            if (touchedFields.primer_apellido || wasSubmitted)
              fieldsToValidate.push("primer_apellido");
            if (fieldsToValidate.length > 0) {
              formMethods.trigger(fieldsToValidate);
            }
          }, 100);
        }
      } else if (tipoId === 2) {
        //  Persona Jurídica - Limpiar campos naturales
        formMethods.setValue("primer_nombre", "", { shouldValidate: false });
        formMethods.setValue("segundo_nombre", "", { shouldValidate: false });
        formMethods.setValue("primer_apellido", "", { shouldValidate: false });
        formMethods.setValue("segundo_apellido", "", { shouldValidate: false });

        // Limpiar errores SIEMPRE
        formMethods.clearErrors("primer_nombre");
        formMethods.clearErrors("segundo_nombre");
        formMethods.clearErrors("primer_apellido");
        formMethods.clearErrors("segundo_apellido");

        // Solo re-validar campos jurídicos si ya fueron tocados o si se intentó enviar
        if (
          wasSubmitted ||
          touchedFields.dv ||
          touchedFields.razon_social ||
          touchedFields.representante_legal
        ) {
          setTimeout(() => {
            const fieldsToValidate = [];
            if (touchedFields.dv || wasSubmitted) fieldsToValidate.push("dv");
            if (touchedFields.razon_social || wasSubmitted)
              fieldsToValidate.push("razon_social");
            if (touchedFields.representante_legal || wasSubmitted)
              fieldsToValidate.push("representante_legal");
            if (fieldsToValidate.length > 0) {
              formMethods.trigger(fieldsToValidate);
            }
          }, 100);
        }
      }
    },
    [],
  );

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

  const formConfig: FormBuilderConfig<TerceroRequest> = useMemo(
    () => ({
      title: "Registro de Tercero",
      subtitle:
        "Complete la información del tercero en las diferentes secciones",
      tabs: [
        {
          id: "general",
          label: "Información General",
          description: "Información Básica",
          rows: [
            {
              cols: 4,
              columns: [
                {
                  type: "select",
                  name: "id_tipo_persona",
                  label: "Tipo Persona",
                  required: "Debes seleccionar el tipo persona",
                  options: tipoPersona,
                  // ✅ Usa onSelect que recibe formMethods
                  onSelect: handleTipoPersonaChange,
                },
                {
                  type: "select",
                  name: "id_tipo_documento",
                  label: "Tipo Documento",
                  required: "Debes seleccionar el tipo documento",
                  options: tipoIdentificacion,
                },
                {
                  type: "text",
                  name: "numero_documento",
                  label: "Número Documento",
                  required: "El número de documento es obligatorio",
                  placeholder: "77777",
                },
                {
                  type: "char",
                  name: "dv",
                  label: "DV",
                  length: 1,
                  charType: "numeric",
                  // ✅ Función dinámica
                  required: (formValues) =>
                    formValues.id_tipo_persona === 2
                      ? "El DV es obligatorio para personas jurídicas"
                      : false,
                  helpText: "(0-9)",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "text",
                  name: "primer_nombre",
                  label: "Primer Nombre",
                  required: (formValues) =>
                    formValues.id_tipo_persona === 1
                      ? "El primer nombre es obligatorio"
                      : false,
                  disabled: (formValues) => formValues.id_tipo_persona === 2,
                  minLength: 2,
                  maxLength: 15,
                },
                {
                  type: "text",
                  name: "segundo_nombre",
                  label: "Segundo Nombre",
                  disabled: (formValues) => formValues.id_tipo_persona === 2,
                  minLength: 2,
                  maxLength: 15,
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "text",
                  name: "primer_apellido",
                  label: "Primer Apellido",
                  required: (formValues) =>
                    formValues.id_tipo_persona === 1
                      ? "El primer apellido es obligatorio"
                      : false,
                  disabled: (formValues) => formValues.id_tipo_persona === 2,
                  minLength: 2,
                  maxLength: 15,
                },
                {
                  type: "text",
                  name: "segundo_apellido",
                  label: "Segundo Apellido",
                  disabled: (formValues) => formValues.id_tipo_persona === 2,
                  minLength: 2,
                  maxLength: 15,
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
                  required: (formValues) =>
                    formValues.id_tipo_persona === 2
                      ? "La razón social es obligatoria"
                      : false,
                  disabled: (formValues) => formValues.id_tipo_persona === 1,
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
                  name: "representante_legal",
                  label: "Representante Legal",
                  required: (formValues) =>
                    formValues.id_tipo_persona === 2
                      ? "El representante legal es obligatorio"
                      : false,
                  disabled: (formValues) => formValues.id_tipo_persona === 1,
                  minLength: 3,
                  maxLength: 100,
                },
              ],
            },
            {
              cols: 3,
              columns: [
                {
                  type: "select",
                  name: "id_genero",
                  label: "Género",
                  required: "Debes seleccionar un género",
                  options: generos,
                },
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
              cols: 2,
              columns: [
                {
                  type: "text",
                  name: "email",
                  label: "Email",
                  placeholder: "example@ecosis.com",
                  minLength: 8,
                  maxLength: 30,
                  required: "Debes anexar un email",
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
              cols: 3,
              columns: [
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
                  label: "Zona rural",
                  options: zonRural,
                  required: "Seleccione una zona",
                },
              ],
            },
            {
              cols: 2,
              columns: [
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
          id: "clase",
          label: "Clase del Tercero",
          description: "Selecciona las clases que aplican para el tercero",
          rows: [
            {
              cols: 2,
              columns: [
                {
                  type: "checkbox-list",
                  name: "clases",
                  label: "Selecciona una clase",
                  required: true,
                  showSearch: false,
                  showSelectAll: false,
                  allowGridView: false,
                  defaultViewMode: "list",
                  options: listClases,
                  minSelections: 1,
                  maxSelections: 5,
                  helpText: "",
                  colSpan: 2,
                },
              ],
            },
          ],
        },
      ],
    }),
    [
      tipoPersona,
      tipoIdentificacion,
      generos,
      departamentos,
      municipios,
      zonRural,
      listActividadesEconomicas,
      listAmbitos,
      listCentralizacions,
      listResponsabilidades,
      listTipoContribuyente,
      listRegimenIva,
      listRegimenDian,
      listClases,
      handleTipoPersonaChange,
      handleDepartamentoChange,
    ],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        // Transformar datos del frontend al formato TerceroRequest
        const payload: TerceroRequest = {
          id_tipo_persona: Number(data.id_tipo_persona),
          id_tipo_documento: Number(data.id_tipo_documento),
          numero_documento: String(data.numero_documento ?? "").trim(), // Ya viene con el nombre correcto
          dv: data.dv !== null && data.dv !== undefined ? String(data.dv) : "0",
          primer_nombre: data.primer_nombre || "",
          segundo_nombre: data.segundo_nombre || "",
          primer_apellido: data.primer_apellido || "",
          segundo_apellido: data.segundo_apellido || "",
          razon_social: data.razon_social || "",
          id_genero: Number(data.id_genero),
          representante_legal: data.representante_legal || "",
          telefono: String(data.telefono || ""),
          telefono_2: data.telefono_2 ? String(data.telefono_2) : "",
          email: data.email || "",
          pagina_web: data.pagina_web || "",
          direccion: data.direccion || "",
          id_pais: 1, // Valor por defecto (Colombia)
          id_departamento: Number(data.id_departamento),
          id_ciudad: Number(data.id_ciudad), // id_municipio → id_ciudad (cambio de nombre)
          id_zona: Number(data.id_zona), // id_zona_rural → id_zona (cambio de nombre)
          estado: Boolean(data.estado), // is_active → estado (cambio de nombre)
          clase_tercero: data.clases || [], // clases → clase_tercero
        };

        if (isEditMode && id) {
          await UpdateTerceroApi(parseInt(id), payload);
        } else {
          await registerTerceroApi(payload);
        }
      },

      onLoadData: async (id: string | number) => {
        try {
          const result = await TerceroByIDApi(parseInt(id.toString()));
          const terceroData = result;

          await handleTipoPersonaChange(terceroData.id_tipo_persona);
          await handleDepartamentoChange(terceroData.id_departamento);
          

          return terceroData;
        } catch (error) {
          throw error;
        }
      },
    }),
    [id, handleTipoPersonaChange, handleDepartamentoChange],
  );

  // Fetch functions
  const fetchTipoPersona = async () => {
    try {
      const res = await TipoPersonaApi();

      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));

        setTipoPersona(arrayJson);
      }
    } catch (error) {
      setTipoPersona([]);
    }
  };

  const fetchGeneros = async () => {
    try {
      const res = await GenerosApi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setGeneros(arrayJson);
      }
    } catch (error) {
      setGeneros([]);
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

  const fetchAmbitos = async () => {
    try {
      const res = await AmbitoApi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        SetAmbitos(arrayJson);
      }
    } catch (error) {
      SetAmbitos([]);
    }
  };

  const fetchCentralizacion = async () => {
    try {
      const res = await CentralizacionApi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        SetlistCentralizacions(arrayJson);
      }
    } catch (error) {
      SetlistCentralizacions([]);
    }
  };

  const fetchResponsabilidades = async () => {
    try {
      const res = await ResponsabilidadesApi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        SetlistResponsabilidades(arrayJson);
      }
    } catch (error) {
      SetlistResponsabilidades([]);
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
        SetlistTipoContribuyente(arrayJson);
      }
    } catch (error) {
      SetlistTipoContribuyente([]);
    }
  };

  const fetchRegimenIva = async () => {
    try {
      const res = await RegimenIvaAPi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        SetlistRegimenIva(arrayJson);
      }
    } catch (error) {
      SetlistRegimenIva([]);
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
        SetlistRegimenDian(arrayJson);
      }
    } catch (error) {
      SetlistRegimenDian([]);
    }
  };

  const fetchClaseTerceros = async () => {
    try {
      const res = await ClaseTerceroAPi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setListClases(arrayJson);
      }
    } catch (error) {
      setListClases([]);
    }
  };

  useEffect(() => {
    fetchTipoPersona();
    fetchGeneros();
    fetchDepartamentos();
    fetchClaseTerceros();
    fetchZonasRurales();
    fetchActividadesEconmicas();
    fetchAmbitos();
    fetchCentralizacion();
    fetchResponsabilidades();
    fetchTipoContribuyente();
    fetchRegimenIva();
    fetchRegimenDian();
  }, []);

  return (
    <FormBuilder<TerceroRequest>
      config={formConfig}
      handlers={formHandlers}
      redirectPath="/config/search-tercero"
      successMessages={{
        create: "Tercero registrado exitosamente",
        update: "Tercero actualizado exitosamente",
      }}
    />
  );
};

export default NewTerceroPage;
