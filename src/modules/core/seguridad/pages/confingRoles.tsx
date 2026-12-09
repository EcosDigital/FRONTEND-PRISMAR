import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../../../shared/context/AuthContext";
import { EmpresaByIDApi, SedeRecentsApi } from "../../GestionEmpresa/api";
import {
  GetConfigRolApi,
  GetFuncionesByModuloApi,
  GetModuleLicenceApi,
  GetSubByFuncionApi,
  RegisterConfigRolApi,
  UpdateConfigRolApi,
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
  const [listSubFunciones, setListSubFunciones] = useState<subFunciones[]>([]);

  // ─── MAPAS PERSISTENTES ──────────────────────────────────────────────────────

  // Catálogo de funciones por módulo (acumulativo, nunca se limpia al cambiar módulo)
  const funcsCatalogRef = useRef<Record<number, Funciones[]>>({});
  // Ids de funciones seleccionadas por módulo (mirror del campo funciones)
  const selectedFuncsRef = useRef<Record<number, number[]>>({});
  // Mirror del valor actual del campo funciones en el formulario
  const formFuncsRef = useRef<number[]>([]);

  // Catálogo de subfunciones por función (acumulativo)
  const subsCatalogRef = useRef<Record<number, subFunciones[]>>({});
  // Ids de subfunciones seleccionadas por función (acumulativo)
  const selectedSubsRef = useRef<Record<number, number[]>>({});
  // Mirror del valor actual del campo subFunciones en el formulario
  const formSubsRef = useRef<number[]>([]);

  // Id del módulo activo actualmente visible en la lista de funciones
  const activeModuloIdRef = useRef<number | null>(null);
  // JSON completo de permisos del rol seleccionado (para restaurar selecciones al navegar)
  const rolJsonRef = useRef<any[]>([]);
  // Mirror de los módulos seleccionados actualmente por el usuario (para preservarlos en re-mounts)
  const selectedModulosRef = useRef<number[]>([]);
  // Id de la función cuyo panel Detalle está visible ahora
  const activeFuncionIdRef = useRef<number | null>(null);

  // ─────────────────────────────────────────────────────────────────────────────

  const [roles, setRoles] = useState<list[]>([]);
  const [sedes, setSedes] = useState<list[]>([]);

  // Rol seleccionado actualmente (para preservarlo en cada re-mount del FormBuilder)
  const [selectedRolId, setSelectedRolId] = useState<number | null>(null);

  // IDs de módulos que vienen activos desde el JSON guardado del rol
  const [activeModuleIds, setActiveModuleIds] = useState<number[]>([]);
  // IDs de funciones activas del módulo actualmente visible (para defaultValues)
  const [activeFuncionIds, setActiveFuncionIds] = useState<number[]>([]);
  // IDs de subfunciones activas de la función actualmente visible (para defaultValues)
  const [activeSubFuncionIds, setActiveSubFuncionIds] = useState<number[]>([]);

  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [existingConfigId, setExistingConfigId] = useState<number | null>(null);
  const [formKey, setFormKey] = useState(0);

  // ─── FETCHERS ────────────────────────────────────────────────────────────────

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
      const res = await GetConfigRolApi(id_rol);

      if (res.data?.exists && Array.isArray(res.data?.json_modules)) {
        const jsonModules = res.data.json_modules;

        // ── Módulos ──────────────────────────────────────────────────────────
        const moduloIds: number[] = jsonModules
          .filter((m: any) => m.id != null)
          .map((m: any) => Number(m.id));

        // ── Pre-poblar SOLO las selecciones (qué funciones/subfunciones ya
        // estaban marcadas), NO el catálogo de opciones disponibles.
        // El catálogo (funcsCatalogRef/subsCatalogRef) se llena bajo demanda,
        // en vivo, la primera vez que se hace clic en cada módulo/función
        // (ver handleModuloSelect/handleFuncionSelect). Si aquí se pre-llenara
        // desde el JSON guardado, cualquier función/subfunción nueva agregada
        // al catálogo DESPUÉS de la última vez que se guardó este rol quedaría
        // oculta para siempre al editar, porque el catálogo ya "existiría" en
        // caché y nunca se volvería a pedir al servidor.
        const newSelectedFuncs: Record<number, number[]> = {};
        const newSelectedSubs: Record<number, number[]> = {};

        for (const modulo of jsonModules) {
          const moduloId = Number(modulo.id);
          const funciones: any[] = Array.isArray(modulo.children) ? modulo.children : [];

          const funcionIds: number[] = [];

          for (const funcion of funciones) {
            const funcionId = Number(funcion.id);
            funcionIds.push(funcionId);

            // Subfunciones ya seleccionadas para esta función
            const subs: any[] = Array.isArray(funcion.children) ? funcion.children : [];
            const subIds: number[] = subs.map((s: any) => Number(s.id));

            if (subIds.length > 0) {
              newSelectedSubs[funcionId] = subIds;
            }
          }

          if (funcionIds.length > 0) {
            newSelectedFuncs[moduloId] = funcionIds;
          }
        }

        // Escribir en los refs persistentes para que el submit los recoja
        selectedFuncsRef.current = newSelectedFuncs;
        selectedSubsRef.current = newSelectedSubs;
        funcsCatalogRef.current = {};
        subsCatalogRef.current = {};

        // Guardar JSON completo para restaurar selecciones al navegar módulos
        rolJsonRef.current = jsonModules;

        // Activar modo edición porque ya existe configuración para este rol
        setIsEditMode(true);
        setExistingConfigId(res.data.id ?? null);

        setActiveModuleIds(moduloIds);
      } else {
        // Sin config previa: modo creación
        selectedFuncsRef.current = {};
        funcsCatalogRef.current = {};
        selectedSubsRef.current = {};
        subsCatalogRef.current = {};
        rolJsonRef.current = [];
        selectedModulosRef.current = [];
        setIsEditMode(false);
        setExistingConfigId(null);
        setActiveModuleIds([]);
        setActiveFuncionIds([]);
        setActiveSubFuncionIds([]);
      }
    } catch (error) {
      setActiveModuleIds([]);
      setActiveFuncionIds([]);
      setActiveSubFuncionIds([]);
    }
  }, []);

  // ─── HANDLERS ────────────────────────────────────────────────────────────────

  // Al seleccionar un módulo:
  // 1. Guardar las subfunciones del panel Detalle activo antes de cambiar
  // 2. Guardar las funciones seleccionadas del módulo anterior
  // 3. Cargar (o recuperar del caché) las funciones del nuevo módulo
  // 4. Limpiar SOLO el panel Detalle (no el historial de otros módulos)
  const handleModuloSelect = useCallback(
    async (item: SelectableListOption) => {
      const newModuloId = Number(item.value);

      // PASO 1: Guardar subs del panel Detalle activo antes de cambiar
      if (activeFuncionIdRef.current !== null) {
        const currentFormSubs = formSubsRef.current ?? [];
        if (currentFormSubs.length > 0) {
          selectedSubsRef.current[activeFuncionIdRef.current] = [...currentFormSubs];
        }
      }

      // PASO 2: Guardar funciones seleccionadas del módulo anterior
      if (activeModuloIdRef.current !== null) {
        const currentFormFuncs = formFuncsRef.current ?? [];
        if (currentFormFuncs.length > 0) {
          selectedFuncsRef.current[activeModuloIdRef.current] = [...currentFormFuncs];
        }
      }

      // Actualizar módulo activo
      activeModuloIdRef.current = newModuloId;

      // PASO 3: Si ya cargamos las funciones de este módulo, reutilizarlas
      if (funcsCatalogRef.current[newModuloId]) {
        setListFunciones(funcsCatalogRef.current[newModuloId]);
        // Restaurar las funciones pre-seleccionadas del JSON para este módulo
        const preselected = selectedFuncsRef.current[newModuloId] ?? [];
        // Limpiar solo el panel Detalle
        activeFuncionIdRef.current = null;
        formSubsRef.current = [];
        setListSubFunciones([]);
        setActiveSubFuncionIds([]);
        // Re-montar FormBuilder con funciones pre-marcadas (DESPUÉS de que el state se actualice)
        setActiveFuncionIds(preselected);
        return;
      }

      try {
        const res = await GetFuncionesByModuloApi(
          String(codigoLicencia),
          newModuloId,
        );

        if (Array.isArray(res?.data)) {
          const funciones: Funciones[] = res.data.map((f: any) => ({
            value: f.id,
            label: f.title,
            id_module: f.id_modulo,
            path: f.path,
          }));

          // Guardar en catálogo acumulativo
          funcsCatalogRef.current[newModuloId] = funciones;
          setListFunciones(funciones);

          // PASO 4: Limpiar solo el panel Detalle (no tocar selectedSubsRef ni selectedFuncsRef)
          activeFuncionIdRef.current = null;
          formSubsRef.current = [];
          setListSubFunciones([]);
          setActiveSubFuncionIds([]);
          // Restaurar funciones pre-seleccionadas del JSON para este módulo
          const preselected = selectedFuncsRef.current[newModuloId] ?? [];
          setActiveFuncionIds(preselected);
        }
      } catch (err) {
        console.error(err);
      }
    },
    [codigoLicencia],
  );

  // Al seleccionar una función:
  // 1. Guardar las subfunciones actuales del panel Detalle antes de cambiar
  // 2. Cargar (o recuperar del caché) las subfunciones de la nueva función
  const handleFuncionSelect = useCallback(
    async (item: SelectableListOption) => {
      const newFuncionId = Number(item.value);

      // PASO 1: Guardar subs del panel activo ANTES de cambiar activeFuncionIdRef
      if (activeFuncionIdRef.current !== null) {
        const currentFormSubs = formSubsRef.current ?? [];
        if (currentFormSubs.length > 0) {
          selectedSubsRef.current[activeFuncionIdRef.current] = [...currentFormSubs];
        }
      }

      activeFuncionIdRef.current = newFuncionId;

      // PASO 2: Si ya cargamos el catálogo de esta función, reutilizarlo
      if (subsCatalogRef.current[newFuncionId]) {
        setListSubFunciones(subsCatalogRef.current[newFuncionId]);
        // Restaurar subfunciones pre-seleccionadas del JSON para esta función
        const preselected = selectedSubsRef.current[newFuncionId] ?? [];
        setActiveSubFuncionIds(preselected);
        return;
      }

      try {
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

          // Guardar en catálogo acumulativo
          subsCatalogRef.current[newFuncionId] = subs;
          setListSubFunciones(subs);
          // Restaurar subfunciones pre-seleccionadas del JSON para esta función
          const preselected = selectedSubsRef.current[newFuncionId] ?? [];
          setActiveSubFuncionIds(preselected);
        }
      } catch (err) {
        throw err;
      }
    },
    [codigoLicencia],
  );

  // ─── EFFECTS ─────────────────────────────────────────────────────────────────

  // Fuerza re-mount del FormBuilder DESPUÉS de que activeModuleIds ya fue actualizado.
  // defaultValues incluye módulos + funciones + subs, así que el re-mount
  // refleja el estado correcto completo.
  useEffect(() => {
    setFormKey((prev) => prev + 1);
  }, [activeModuleIds]);

  // Re-monta también cuando cambian las funciones activas (al navegar entre módulos),
  // para que defaultValues.funciones se aplique en el nuevo mount.
  // Sincronizamos activeModuleIds con lo que el usuario tiene seleccionado en ese momento.
  useEffect(() => {
    if (activeFuncionIds.length > 0) {
      // Preservar los módulos que el usuario tiene seleccionados actualmente
      if (selectedModulosRef.current.length > 0) {
        setActiveModuleIds(selectedModulosRef.current);
      }
      setFormKey((prev) => prev + 1);
    }
  }, [activeFuncionIds]);

  // Re-monta también cuando cambian las subfunciones activas (al navegar entre funciones).
  useEffect(() => {
    if (activeSubFuncionIds.length > 0) {
      if (selectedModulosRef.current.length > 0) {
        setActiveModuleIds(selectedModulosRef.current);
      }
      setFormKey((prev) => prev + 1);
    }
  }, [activeSubFuncionIds]);

  useEffect(() => {
    fetchEmpresa(Number(user.id_empresa));
    fetchRoles();
    fetchSedes();
  }, [user]);

  useEffect(() => {
    if (!codigoLicencia) return;
    fetchModulesLicense(String(codigoLicencia));
  }, [codigoLicencia]);

  // ─── FORM CONFIG ─────────────────────────────────────────────────────────────

  const formConfig: FormBuilderConfig<RolConfigRequest> = useMemo(
    () => ({
      title: "Configurar Roles",
      subtitle: "Parametrize los roles de usuario",
      defaultValues: {
        id_rol: selectedRolId ?? undefined,
        modulos: activeModuleIds,
        funciones: activeFuncionIds,
        subFunciones: activeSubFuncionIds,
      },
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
                  setSelectedRolId(Number(value));
                  fetchConfigByRol(Number(value));
                } else {
                  setSelectedRolId(null);
                  setIsEditMode(false);
                  setExistingConfigId(null);
                  setActiveModuleIds([]);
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
              // Trackear en tiempo real los módulos seleccionados para preservarlos en re-mounts
              onChange: (selectedIds: any) => {
                const ids = Array.from(selectedIds as Iterable<number>);
                selectedModulosRef.current = ids;
              },
            },
            {
              type: "selectable-list",
              name: "funciones",
              label: "Funciones",
              options: listFunciones,
              listBgClass: "bg-blue-50 dark:bg-blue-950/20",
              selectButtonLabel: "Cargar subfunciones de esta función",
              onSelectItem: handleFuncionSelect,
              // Mirror actualizado en tiempo real para poder guardarlo al cambiar módulo
              onChange: (selectedIds: any) => {
                const ids = Array.from(selectedIds as Iterable<number>);
                formFuncsRef.current = ids;
                // Persistir inmediatamente si hay módulo activo
                if (activeModuloIdRef.current !== null && ids.length > 0) {
                  selectedFuncsRef.current[activeModuloIdRef.current] = ids;
                }
              },
            },
            {
              type: "selectable-list",
              name: "subFunciones",
              label: "Detalle",
              options: listSubFunciones,
              listBgClass: "bg-blue-50 dark:bg-blue-950/20",
              selectButtonLabel: "Seleccionar detalle",
              // Mirror actualizado en tiempo real
              onChange: (selectedIds: any) => {
                const ids = Array.from(selectedIds as Iterable<number>);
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
    [listModules, listFunciones, listSubFunciones, sedes, roles, fetchConfigByRol, activeModuleIds, activeFuncionIds, activeSubFuncionIds, selectedRolId],
  );

  // ─── FORM HANDLERS ───────────────────────────────────────────────────────────

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, _isEditModeFromForm: boolean) => {

        // CRÍTICO: Guardar el estado del panel activo justo antes de construir el JSON,
        // por si el usuario no cambió de función/módulo antes de hacer submit.
        if (activeFuncionIdRef.current !== null) {
          const currentFormSubs = formSubsRef.current ?? [];
          if (currentFormSubs.length > 0) {
            selectedSubsRef.current[activeFuncionIdRef.current] = [...currentFormSubs];
          }
        }
        if (activeModuloIdRef.current !== null) {
          const currentFormFuncs = formFuncsRef.current ?? [];
          if (currentFormFuncs.length > 0) {
            selectedFuncsRef.current[activeModuloIdRef.current] = [...currentFormFuncs];
          }
        }

        const modulos = (data.modulos as number[])
          .map((id: number) => {
            const modulo = listModules.find((m) => m.value === id);
            if (!modulo) return null;

            // ✅ Leer funciones del catálogo acumulado por módulo, NO de listFunciones
            // (listFunciones solo contiene las funciones del último módulo visitado)
            const todasLasFunciones = funcsCatalogRef.current[id] ?? [];

            // Las funciones seleccionadas para este módulo vienen del mapa persistente
            // Se cruza con data.funciones para respetar lo que tiene el form también
            const funcionesSeleccionadasIds = new Set([
              ...(selectedFuncsRef.current[id] ?? []),
              // También incluir lo que esté en el form actual si el módulo activo coincide
              ...(activeModuloIdRef.current === id ? (formFuncsRef.current ?? []) : []),
            ]);

            // Filtrar solo las que pertenecen a este módulo
            const funcionesDelModulo = todasLasFunciones.filter((f) =>
              funcionesSeleccionadasIds.has(f.value)
            );

            const funciones = funcionesDelModulo.map((funcion) => {
              // ✅ Leer subfunciones del mapa persistente, no de data.subFunciones
              const selectedSubIds = Array.from(
                selectedSubsRef.current[funcion.value] ?? []
              );
              const catalogSubs = subsCatalogRef.current[funcion.value] ?? [];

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
                id: funcion.value,
                title: funcion.label,
                icon: null,
                path: funcion.path ?? "",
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
          })
          .filter(Boolean);

        const json = {
          id_rol: data.id_rol,
          sedes: data.sedes,
          json: modulos,
        };

        if (isEditMode && selectedRolId !== null) {
          // Actualizar usando el ID del ROL seleccionado (endpoint: PUT /roles/config/:id_rol)
          await UpdateConfigRolApi(selectedRolId, { json: modulos });
        } else {
          // Crear nueva configuración
          await RegisterConfigRolApi(json);
        }

        // Reset completo del formulario y todos los mapas
        funcsCatalogRef.current = {};
        selectedFuncsRef.current = {};
        formFuncsRef.current = [];
        subsCatalogRef.current = {};
        selectedSubsRef.current = {};
        formSubsRef.current = [];
        activeFuncionIdRef.current = null;
        activeModuloIdRef.current = null;
        setListFunciones([]);
        setListSubFunciones([]);
        rolJsonRef.current = [];
        selectedModulosRef.current = [];
        setSelectedRolId(null);
        setActiveModuleIds([]);
        setActiveFuncionIds([]);
        setActiveSubFuncionIds([]);
        setFormKey((prev) => prev + 1);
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

  // ─── RENDER ──────────────────────────────────────────────────────────────────

  return (
    <>
      <FormBuilder<RolConfigRequest>
        key={formKey}
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/config-roles"
        successMessages={{
          create: "Rol configurado exitosamente",
          update: "Rol actualizado exitosamente",
        }}
      />
    </>
  );
};

export default ConfigRoles;