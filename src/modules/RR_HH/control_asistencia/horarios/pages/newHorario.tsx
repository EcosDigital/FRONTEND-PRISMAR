import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  TrashIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";

import Toast, { useToast } from "@/shared/components/common/toast.tsx";
import { FormBuilderConfig } from "@/shared/types/formBuilder.ts";
import { FormBuilder } from "@/shared/components/form/FormBuilder.tsx";
import { GetHorarioByIDApi, RegisterHorarioApi, UpdateHorarioApi } from "../api";
import { BloqueHorarioRequest, HorarioRequest } from "../types";

// ─── Clases reutilizables (estándar Prismar) ──────────────────────────────────
const inputCls = [
  "w-full h-9 px-3 text-sm rounded-lg transition-colors",
  "border border-gray-300 dark:border-gray-700",
  "bg-gray-50 dark:bg-gray-800",
  "text-gray-800 dark:text-gray-200",
  "placeholder-gray-400 dark:placeholder-gray-600",
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400",
].join(" ");

const labelCls = "text-xs font-medium text-gray-600 dark:text-gray-400";

// ─── Bloque vacío ─────────────────────────────────────────────────────────────
const bloqueVacio = (): BloqueHorarioRequest => ({
  hora_entrada: "",
  hora_salida:  "",
  orden:        0,
});

// ─── Componente ───────────────────────────────────────────────────────────────
const NewHorarioPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditMode = !!id;
  const { toast, showToast, hideToast } = useToast();

  // ── Bloques (estado externo al FormBuilder) ───────────────────
  const [bloques, setBloques] = useState<BloqueHorarioRequest[]>([bloqueVacio()]);
  const [bloqueError, setBloqueError] = useState<string>("");

  // Ref para que formHandlers.onSubmit acceda al valor más reciente sin re-crear el memo
  const bloquesRef = useRef(bloques);
  useEffect(() => { bloquesRef.current = bloques; }, [bloques]);

  // Ref para leer el valor literal del input codigo desde el DOM
  // evita que react-hook-form convierta "002" → 2
  const getCodigoLiteral = useCallback((): string => {
    // Leer directamente del DOM para evitar que react-hook-form
    // convierta strings numéricos como "002" al número 2
    const el = document.querySelector<HTMLInputElement>('input[name="codigo"]');
    if (el) return el.value.trim().toUpperCase();
    return "";
  }, []);

  // ── Gestión de bloques ────────────────────────────────────────
  const handleAgregarBloque = () => {
    setBloques((prev) => [...prev, bloqueVacio()]);
    setBloqueError("");
  };

  const handleEliminarBloque = (index: number) => {
    if (bloques.length === 1) return;
    setBloques((prev) => prev.filter((_, i) => i !== index));
  };

  const handleBloqueChange = (
    index: number,
    field: keyof BloqueHorarioRequest,
    value: string,
  ) => {
    setBloques((prev) =>
      prev.map((b, i) => (i === index ? { ...b, [field]: value } : b)),
    );
    setBloqueError("");
  };

  // ── Validación de bloques ─────────────────────────────────────
  const validarBloques = (): string => {
    if (bloquesRef.current.length === 0)
      return "Debes agregar al menos un bloque horario";
    for (let i = 0; i < bloquesRef.current.length; i++) {
      const b = bloquesRef.current[i];
      if (!b.hora_entrada) return `El bloque ${i + 1} no tiene hora de entrada`;
      if (!b.hora_salida)  return `El bloque ${i + 1} no tiene hora de salida`;
      if (b.hora_salida <= b.hora_entrada)
        return `En el bloque ${i + 1} la hora de salida debe ser posterior a la entrada`;
    }
    return "";
  };

  // ── FormBuilder config ────────────────────────────────────────
  const formConfig: FormBuilderConfig<HorarioRequest> = useMemo(
    () => ({
      title:    isEditMode ? "Editar Horario" : "Nuevo Horario",
      subtitle: "Define la plantilla de horario reutilizable",
      tabs: [
        {
          id:          "general",
          label:       "General",
          description: "Identificación y configuración del horario",
          rows: [
            {
              cols: 2,
              columns: [
                {
                  type:        "text" as const,
                  name:        "codigo" as const,
                  label:       "Código",
                  required:    "Debe proporcionar un código",
                  placeholder: "ADM, MED_AM...",
                  disabled:    isEditMode,
                  setValueAs:  (v: any) => String(v ?? ""),
                },
                {
                  type:        "number" as const,
                  name:        "minutos_tolerancia" as const,
                  label:       "Minutos de tolerancia",
                  placeholder: "0",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type:        "text",
                  name:        "nombre",
                  label:       "Nombre del horario",
                  required:    "Debe proporcionar un nombre",
                  placeholder: "Ej: Horario Administrativo, Médico Turno Mañana...",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type:        "text",
                  name:        "descripcion",
                  label:       "Descripción",
                  placeholder: "Descripción opcional del horario",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type:          "switch",
                  name:          "activo",
                  label:         "Estado",
                  activeLabel:   "Horario activo",
                  inactiveLabel: "Horario inactivo",
                },
              ],
            },
          ],
        },
      ],
    }),
    [],
  );

  // ── FormBuilder handlers ──────────────────────────────────────
  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, editMode: boolean) => {
        try {
          if (editMode && id) {
            // Edición: solo datos básicos — bloques son inmutables
            await UpdateHorarioApi(parseInt(id), {
              nombre:             String(data.nombre),
              descripcion:        data.descripcion || undefined,
              minutos_tolerancia: Number(data.minutos_tolerancia) || 0,
            });
          } else {
            // Creación: validar bloques e incluirlos en el payload
            const err = validarBloques();
            if (err) {
              setBloqueError(err);
              throw new Error(err);
            }

            const payload: HorarioRequest = {
              codigo:             getCodigoLiteral() || `${data.codigo ?? ""}`.trim().toUpperCase(),
              nombre:             String(data.nombre),
              descripcion:        data.descripcion || undefined,
              minutos_tolerancia: Number(data.minutos_tolerancia) || 0,
              activo:             data.activo ?? true,
              bloques:            bloquesRef.current.map((b, i) => ({ ...b, orden: i + 1 })),
            };

            await RegisterHorarioApi(payload);
          }
        } catch (error: any) {
          const errorMsg =
            error?.response?.data?.error ||
            error?.response?.data?.detalle ||
            error?.message ||
            "Error al procesar la solicitud";
          showToast("error", "¡Error!", errorMsg);
          throw error;
        }
      },

      onLoadData: async (recordId: string | number) => {
        try {
          const data = await GetHorarioByIDApi(parseInt(recordId.toString()));
          if (Array.isArray(data.bloques) && data.bloques.length > 0) {
            setBloques(
              data.bloques.map((b: any) => ({
                hora_entrada: b.hora_entrada ?? "",
                hora_salida:  b.hora_salida  ?? "",
                orden:        b.orden        ?? 0,
              })),
            );
          }
          return data;
        } catch (error) {
          throw error;
        }
      },
    }),
    [],
  );

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── FormBuilder (cabecera del horario) ─────────────────── */}
      <FormBuilder<HorarioRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/RRHH/search-horarios"
        successMessages={{
          create: "Horario registrado exitosamente",
          update: "Horario actualizado exitosamente",
        }}
      />

      {/* ── Sección de bloques horarios ────────────────────────── */}
      <div className="mt-4">

        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ClockIcon className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Bloques horarios
            </span>
            {bloques.length > 0 && (
              <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-full text-xs font-medium">
                {bloques.length}
              </span>
            )}
            {isEditMode && (
              <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 rounded-full text-xs font-medium">
                Solo lectura
              </span>
            )}
          </div>
          {!isEditMode && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleAgregarBloque}
              className="h-7 px-3 flex items-center gap-1.5 text-xs font-medium rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 transition-colors"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              Agregar bloque
            </motion.button>
          )}
        </div>

        {/* Lista de bloques */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-white dark:bg-gray-900">

          {/* Header de columnas */}
          <div className="grid grid-cols-[2rem_1fr_1fr_2rem] gap-3 px-4 py-2 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700">
            <span />
            <p className={labelCls}>Hora entrada</p>
            <p className={labelCls}>Hora salida</p>
            <span />
          </div>

          <div className="p-3 space-y-2">
            <AnimatePresence>
              {bloques.map((bloque, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0  }}
                  exit={{   opacity: 0, x:  8  }}
                  transition={{ duration: 0.15 }}
                  className="grid grid-cols-[2rem_1fr_1fr_2rem] gap-3 items-center"
                >
                  {/* Número */}
                  <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {index + 1}
                  </div>

                  {/* Hora entrada */}
                  <input
                    type="time"
                    value={bloque.hora_entrada}
                    readOnly={isEditMode}
                    onChange={(e) => !isEditMode && handleBloqueChange(index, "hora_entrada", e.target.value)}
                    className={isEditMode
                      ? inputCls + " opacity-60 cursor-not-allowed bg-gray-100 dark:bg-gray-700"
                      : inputCls}
                  />

                  {/* Hora salida */}
                  <input
                    type="time"
                    value={bloque.hora_salida}
                    readOnly={isEditMode}
                    onChange={(e) => !isEditMode && handleBloqueChange(index, "hora_salida", e.target.value)}
                    className={isEditMode
                      ? inputCls + " opacity-60 cursor-not-allowed bg-gray-100 dark:bg-gray-700"
                      : inputCls}
                  />

                  {/* Eliminar — solo en creación */}
                  {!isEditMode ? (
                    <button
                      type="button"
                      onClick={() => handleEliminarBloque(index)}
                      disabled={bloques.length === 1}
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span />
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {bloques.length > 1 && (
              <p className="text-xs text-gray-400 dark:text-gray-600 pt-1 pl-10">
                Jornada partida · {bloques.length} bloques definidos
              </p>
            )}
          </div>
        </div>

        {/* Error de bloques — solo relevante en creación */}
        <AnimatePresence>
          {bloqueError && !isEditMode && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0  }}
              exit={{   opacity: 0          }}
              className="mt-2 text-xs text-red-500 dark:text-red-400"
            >
              {bloqueError}
            </motion.p>
          )}
        </AnimatePresence>
      </div>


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

export default NewHorarioPage;