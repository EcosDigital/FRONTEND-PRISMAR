import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";

import Toast, { useToast } from "@/shared/components/common/toast.tsx";
import { FormBuilderConfig } from "@/shared/types/formBuilder.tsx";
import { FormBuilder } from "@/shared/components/form/FormBuilder.tsx";
import { CuentaContableRequest, RefCuentaPadre, RefItem, ReferenciasContables } from "../type.ts";
import {
  GetCuentaByIDApi,
  GetReferenciasContablesApi,
  RegisterCuentaApi,
  UpdateCuentaApi,
} from "../api";

const NewCuentaPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [naturalezas,   setNaturalezas]   = useState<RefItem[]>([]);
  const [tiposCuenta,   setTiposCuenta]   = useState<RefItem[]>([]);
  const [niveles,       setNiveles]       = useState<RefItem[]>([]);
  const [cuentasPadre,  setCuentasPadre]  = useState<RefCuentaPadre[]>([]);

  const { toast, showToast, hideToast } = useToast();

  // ── Cargar referencias ─────────────────────────────────────────────────────
  useEffect(() => {
    const excludeId = id ? parseInt(id) : undefined;
    GetReferenciasContablesApi(excludeId)
      .then((refs: ReferenciasContables) => {
        setNaturalezas(refs.naturalezas ?? []);
        setTiposCuenta(refs.tipos_cuenta ?? []);
        setNiveles(refs.niveles ?? []);
        setCuentasPadre(refs.cuentas_padre ?? []);
      })
      .catch(() => showToast("error", "Error", "No se pudieron cargar las referencias."));
  }, [id]);

  // ── Opciones para selects ──────────────────────────────────────────────────
  const optsNaturaleza  = useMemo(() => naturalezas.map((n) => ({ value: n.id, label: n.nombre })), [naturalezas]);
  const optsTipo        = useMemo(() => tiposCuenta.map((t) => ({ value: t.id, label: t.nombre })), [tiposCuenta]);
  const optsNivel       = useMemo(() => niveles.map((nv) => ({ value: nv.id, label: nv.nombre })), [niveles]);
  const optsPadre       = useMemo(() =>
    cuentasPadre.map((p) => ({
      value: p.id,
      label: `${p.codigo_cuenta} — ${p.nombre_cuenta} (${p.nivel_cuenta})`,
    })),
    [cuentasPadre]
  );

  // ── FormBuilder config ─────────────────────────────────────────────────────
  const formConfig: FormBuilderConfig<CuentaContableRequest> = useMemo(
    () => ({
      title:    "Cuenta Contable",
      subtitle: "Registro en el plan de cuentas de la empresa",
      tabs: [
        {
          id:          "general",
          label:       "Información",
          description: "Datos de identificación y clasificación de la cuenta",
          rows: [
            {
              cols: 2,
              columns: [
                {
                  type:        "text",
                  name:        "codigo_cuenta",
                  label:       "Código de cuenta",
                  required:    "El código es obligatorio",
                  placeholder: "Ej: 1105",
                },
                {
                  type:     "select",
                  name:     "id_nivel_cuenta",
                  label:    "Nivel",
                  required: "Selecciona el nivel",
                  options:  optsNivel,
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type:        "text",
                  name:        "nombre_cuenta",
                  label:       "Nombre de la cuenta",
                  required:    "El nombre es obligatorio",
                  placeholder: "Ej: Caja General",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type:     "select",
                  name:     "id_naturaleza",
                  label:    "Naturaleza contable",
                  required: "Selecciona la naturaleza",
                  options:  optsNaturaleza,
                },
                {
                  type:    "select",
                  name:    "id_tipo_cuenta",
                  label:   "Tipo de cuenta",
                  options: optsTipo,
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type:    "select",
                  name:    "id_cuenta_padre",
                  label:   "Cuenta padre",
                  options: optsPadre,
                },
              ],
            },
          ],
        },
        {
          id:          "configuracion",
          label:       "Configuración",
          description: "Comportamiento de la cuenta en los movimientos",
          rows: [
            {
              cols: 3,
              columns: [
                {
                  type:          "switch",
                  name:          "permite_movimientos",
                  label:         "Permite movimientos",
                  activeLabel:   "Sí permite",
                  inactiveLabel: "No permite",
                },
                {
                  type:          "switch",
                  name:          "requiere_tercero",
                  label:         "Requiere tercero",
                  activeLabel:   "Requerido",
                  inactiveLabel: "No requerido",
                },
                {
                  type:          "switch",
                  name:          "requiere_centro_costo",
                  label:         "Requiere centro de costo",
                  activeLabel:   "Requerido",
                  inactiveLabel: "No requerido",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type:          "switch",
                  name:          "is_active",
                  label:         "Estado",
                  activeLabel:   "Cuenta Activa",
                  inactiveLabel: "Cuenta Inactiva",
                },
              ],
            },
          ],
        },
      ],
    }),
    [optsNaturaleza, optsTipo, optsNivel, optsPadre]
  );

  // ── Handlers submit / load ─────────────────────────────────────────────────
  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        try {
          const payload: CuentaContableRequest = {
            codigo_cuenta:         String(data.codigo_cuenta).trim(),
            nombre_cuenta:         String(data.nombre_cuenta).trim(),
            id_cuenta_padre:       data.id_cuenta_padre ? Number(data.id_cuenta_padre) : undefined,
            id_naturaleza:         Number(data.id_naturaleza),
            id_tipo_cuenta:        data.id_tipo_cuenta ? Number(data.id_tipo_cuenta) : undefined,
            id_nivel_cuenta:       Number(data.id_nivel_cuenta),
            permite_movimientos:   data.permite_movimientos ?? true,
            requiere_tercero:      data.requiere_tercero ?? false,
            requiere_centro_costo: data.requiere_centro_costo ?? false,
            is_active:             data.is_active ?? true,
          };

          if (isEditMode && id) {
            await UpdateCuentaApi(parseInt(id), payload);
          } else {
            await RegisterCuentaApi(payload);
          }
        } catch (error: any) {
          const msg =
            error.response?.data?.error ||
            error.response?.data?.detalle ||
            "Error al procesar la solicitud";
          showToast("error", "¡Error!", msg);
          throw error;
        }
      },

      onLoadData: async (entityId: string | number) => {
        const data = await GetCuentaByIDApi(parseInt(entityId.toString()));
        return data;
      },
    }),
    [id]
  );

  return (
    <>
      <FormBuilder<CuentaContableRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/contabilidad/search-cuentas"
        successMessages={{
          create: "Cuenta contable registrada exitosamente",
          update: "Cuenta contable actualizada exitosamente",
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

export default NewCuentaPage;