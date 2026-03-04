import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../../../shared/context/AuthContext";
import { EmpresaByIDApi, SedeRecentsApi } from "../../GestionEmpresa/api";
import {
  GetFuncionesByModuloApi,
  GetModuleLicenceApi,
  GetSubByFuncionApi,
  RegisterConfigRolApi,
  RolesRecentsApi,
} from "../api";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { RolConfigRequest } from "../types";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { list } from "../../../../shared/types";
import { SelectableListOption } from "../../../../shared/components/form/fieldRenderers";

export interface modules {
  value: number;
  label: string;
  icon?: any;
  bg_color?: string;
  br_color?: string;
  path?: string;
}

export interface Funciones {
  value: number;
  label: string;
  id_module: number;
  path?: string;
}

export interface subFunciones {
  value: number;
  label: string;
  id_funcion: number;
  path?: string;
}

const ConfigRoles: React.FC = () => {
  const { user } = useAuth();

  const [codigoLicencia, setCodigoLicencia] = useState<string | null>(null);
  const [listModules, setListModules] = useState<modules[]>([]);
  const [listFunciones, setListFunciones] = useState<Funciones[]>([]);

  // Subfunciones visibles en el panel "Detalle" (las de la función activa)
  const [listSubFunciones, setListSubFunciones] = useState<subFunciones[]>([]);

  // ─── MAPA PERSISTENTE ────────────────────────────────────────────────────────
  // Guarda qué subfunciones están disponibles por función (catalog)
  const subsCatalogRef = useRef<Record<number, subFunciones[]>>({});
  // Guarda qué ids de subfunciones seleccionó el usuario por función
  const selectedSubsRef = useRef<Record<number, number[]>>({});
  // Id de la función cuyo panel Detalle está visible ahora
  const activeFuncionIdRef = useRef<number | null>(null);
  // Mirror del valor actual del campo subFunciones en el formulario
  // Se actualiza en cada onChange para que handleFuncionSelect pueda leerlo
  const formSubsRef = useRef<number[]>([]);
  // ─────────────────────────────────────────────────────────────────────────────

  const [roles, setRoles] = useState<list[]>([]);
  const [sedes, setSedes] = useState<list[]>([]);

  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [existingConfigId, setExistingConfigId] = useState<number | null>(null);
  const [formKey, setFormKey] = useState(0);

  const fetchEmpresa = async (id_empresa: number) => {
    try {
      const data = await EmpresaByIDApi(id_empresa);
      setCodigoLicencia(data.data[0].codigo_licencia);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchModulesLicense = async (codigo: String) => {
    try {
      const res = await GetModuleLicenceApi(codigo);
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
          icon: item.icono,
          bg_color: item.color,
          br_color: item.bg_color,
        }));
        setListModules(arrayJson);
      }
    } catch (error) {
      setListModules([]);
    }
  };

  const fetchRoles = async () => {
    try {
      const res = await RolesRecentsApi();
      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setRoles(arrayJson);
      }
    } catch (error) {
      setRoles([]);
    }
  };

  const fetchSedes = async () => {
    try {
      const res = await SedeRecentsApi();
      if (Array.isArray(res)) {
        const arrayJson = res.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));
        setSedes(arrayJson);
      }
    } catch (error) {
      setSedes([]);
    }
  };

  const fetchConfigByRol = useCallback(async (id_rol: number) => {
    try {
      console.log(id_rol);
    } catch (error) {}
  }, []);

  // Al seleccionar un módulo: cargar sus funciones y limpiar todo lo de Detalle
  const handleModuloSelect = useCallback(
    async (item: SelectableListOption) => {
      try {
        const res = await GetFuncionesByModuloApi(
          String(codigoLicencia),
          Number(item.value),
        );
        if (Array.isArray(res?.data)) {
          setListFunciones(
            res.data.map((f: any) => ({
              value: f.id,
              label: f.title,
              id_module: f.id_modulo,
              path: f.path,
            })),
          );

          // Limpiar mapa de subs al cambiar módulo
          subsCatalogRef.current = {};
          selectedSubsRef.current = {};
          activeFuncionIdRef.current = null;
          formSubsRef.current = [];
          setListSubFunciones([]);
        }
      } catch (err) {
        console.error(err);
      }
    },
    [codigoLicencia],
  );

  // Al seleccionar una función:
  // 1. Guardar las selecciones actuales del panel Detalle antes de cambiar
  // 2. Cargar (o recuperar del cache) las subs de la nueva función
  // 3. Restaurar los checks que el usuario ya había marcado para esa función
  const handleFuncionSelect = useCallback(
    async (item: SelectableListOption) => {
      const newFuncionId = Number(item.value);

      // ── PASO CRÍTICO: leer y guardar las selecciones actuales del campo
      // subFunciones del formulario ANTES de cambiar activeFuncionIdRef.
      // Cuando listSubFunciones cambie, el Controller se resetea a [] y dispara
      // onChange([]) — si ya guardamos aquí, ese reset no sobreescribe nada.
      if (activeFuncionIdRef.current !== null) {
        const currentFormSubs = formSubsRef.current ?? [];
        if (currentFormSubs.length > 0) {
          selectedSubsRef.current[activeFuncionIdRef.current] = [...currentFormSubs];
        }
      }

      activeFuncionIdRef.current = newFuncionId;

      try {
        // Si ya cargamos el catálogo de esta función, reutilizarlo
        if (subsCatalogRef.current[newFuncionId]) {
          setListSubFunciones(subsCatalogRef.current[newFuncionId]);
          return;
        }

        const res = await GetSubByFuncionApi(
          String(codigoLicencia),
          newFuncionId,
        );
        if (Array.isArray(res?.data)) {
          const subs: subFunciones[] = res.data.map((f: any) => ({
            value: f.id,
            label: f.nombre,
            id_funcion: f.id_funcion,
            path: f.ruta_acceso,
          }));

          // Guardar en catálogo para no repetir la llamada
          subsCatalogRef.current[newFuncionId] = subs;
          setListSubFunciones(subs);
        }
      } catch (err) {
        throw err;
      }
    },
    [codigoLicencia],
  );

  useEffect(() => {
    fetchEmpresa(Number(user.id_empresa));
    fetchRoles();
    fetchSedes();
  }, [user]);

  useEffect(() => {
    if (!codigoLicencia) return;
    fetchModulesLicense(String(codigoLicencia));
  }, [codigoLicencia]);

  const formConfig: FormBuilderConfig<RolConfigRequest> = useMemo(
    () => ({
      title: "Configurar Roles",
      subtitle: "Parametrize los roles de usuario",
      rows: [
        {
          cols: 2,
          columns: [
            {
              type: "select",
              name: "id_rol",
              label: "Rol",
              required: "Debe seleccionar un rol",
              options: roles,
              onChange: (value: any) => {
                if (value) {
                  fetchConfigByRol(Number(value));
                } else {
                  setIsEditMode(false);
                  setExistingConfigId(null);
                }
              },
            },
          ],
        },
        {
          cols: 3,
          columns: [
            {
              type: "selectable-list",
              name: "modulos",
              label: "Módulos",
              options: listModules,
              showSearch: false,
              listBgClass: "bg-blue-50 dark:bg-blue-950/20",
              selectButtonLabel: "Cargar funciones de este módulo",
              onSelectItem: handleModuloSelect,
            },
            {
              type: "selectable-list",
              name: "funciones",
              label: "Funciones",
              options: listFunciones,
              listBgClass: "bg-blue-50 dark:bg-blue-950/20",
              selectButtonLabel: "Cargar subfunciones de esta función",
              onSelectItem: handleFuncionSelect,
            },
            {
              type: "selectable-list",
              name: "subFunciones",
              label: "Detalle",
              options: listSubFunciones,
              listBgClass: "bg-blue-50 dark:bg-blue-950/20",
              selectButtonLabel: "Cargar funciones de este módulo",
              // Captura cada check/uncheck en tiempo real y lo persiste en el ref
              // para que al cambiar de función no se pierdan las selecciones previas
              onChange: (selectedIds: any) => {
                const ids = Array.from(selectedIds as Iterable<number>);
                // Mantener mirror actualizado siempre
                formSubsRef.current = ids;
                // Solo persistir si hay selecciones reales.
                // El Controller emite onChange([]) al resetear cuando cambian
                // las options — ignoramos ese reset vacío para no borrar lo guardado.
                if (activeFuncionIdRef.current !== null && ids.length > 0) {
                  selectedSubsRef.current[activeFuncionIdRef.current] = ids;
                }
              },
            },
          ],
        },
        {
          cols: 1,
          columns: [
            {
              type: "checkbox-list",
              name: "sedes",
              label: "Selecciona una sede",
              required: true,
              showSearch: false,
              showSelectAll: false,
              allowGridView: false,
              defaultViewMode: "list",
              options: sedes,
              minSelections: 1,
              maxSelections: 5,
              helpText: "",
              colSpan: 2,
            },
          ],
        },
      ],
    }),
    [listModules, listFunciones, listSubFunciones, sedes, roles, fetchConfigByRol],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, _isEditModeFromForm: boolean) => {
        // El onChange del campo subFunciones ya persistió todo en tiempo real.
        // Solo necesitamos leer selectedSubsRef al construir el JSON.
        const modulos = data.modulos.map((id: number) => {
          const modulo = listModules.find((m) => m.value === id);
          if (!modulo) return null;

          const funciones = data.funciones
            .filter((idFuncion: number) => {
              const funcion = listFunciones.find((f) => f.value === idFuncion);
              return funcion?.id_module === id;
            })
            .map((idFuncion: number) => {
              const funcion = listFunciones.find((f) => f.value === idFuncion);

              // ── Leer del mapa persistente, no de data.subFunciones ──
              const selectedSubIds = Array.from(selectedSubsRef.current[idFuncion] ?? []);
              const catalogSubs = subsCatalogRef.current[idFuncion] ?? [];

              const subFunciones = selectedSubIds
                .map((idSub: number) => {
                  const sub = catalogSubs.find((s) => s.value === idSub);
                  if (!sub) return null;
                  return {
                    id: sub.value,
                    title: sub.label,
                    icon: null,
                    path: sub.path ?? "",
                  };
                })
                .filter(Boolean);

              return {
                id: funcion?.value,
                title: funcion?.label,
                icon: null,
                path: funcion?.path ?? "",
                children: subFunciones,
              };
            });

          return {
            id: modulo.value,
            title: modulo.label,
            icon: modulo.icon,
            bg_color: modulo.bg_color,
            br_color: modulo.br_color,
            path: "",
            children: funciones,
          };
        });

        const json = {
          id_rol: data.id_rol,
          sedes: data.sedes,
          json: modulos,
        };

        if (isEditMode && existingConfigId !== null) {
          // await UpdateConfigRolApi(existingConfigId, json)
        } else {
           RegisterConfigRolApi(json)
        }

         setFormKey(prev => prev + 1);
      },

      onLoadData: async (id: string | number) => {
        try {
        } catch (error) {
          throw error;
        }
      },
    }),
    [listModules, listFunciones, isEditMode, existingConfigId],
  );

  return (
    <>
      <FormBuilder<RolConfigRequest>
        key={formKey}
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/config-roles"
        successMessages={{
          create: "Usuario registrado exitosamente",
          update: "Usuario actualizado exitosamente",
        }}
      />
    </>
  );
};

export default ConfigRoles;