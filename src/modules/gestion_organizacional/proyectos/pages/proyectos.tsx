import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  FolderIcon,
  XMarkIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  PlayIcon,
  PauseIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";

import Toast, { useToast } from "@/shared/components/common/toast";
import PageHeader          from "@/shared/components/common/pageHeader";
import Card                from "@/shared/components/ui/Card";

import {
  ActualizarProyectoApi,
  CrearProyectoApi,
  EliminarProyectoApi,
  GetCatalogosProyectosApi,
  GetProyectosApi,
} from "../api";
import {
  ActualizarProyectoRequest,
  CatalogoResponse,
  CrearProyectoRequest,
  ESTADO_CANCELADO,
  ESTADO_EN_PAUSA,
  ESTADO_EN_PROGRESO,
  ESTADO_FINALIZADO,
  ESTADO_PLANEACION,
  FiltrosProyecto,
  PRIORIDAD_ALTA,
  PRIORIDAD_BAJA,
  PRIORIDAD_CRITICA,
  PRIORIDAD_MEDIA,
  Proyecto,
} from "../types";

// ─── Mapas visuales ───────────────────────────────────────────────────────────

const ESTADO_VISUAL: Record<number, { badge: string; dot: string; icon: React.ElementType }> = {
  [ESTADO_PLANEACION]:  { badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",       dot: "bg-blue-500",    icon: ClipboardDocumentListIcon },
  [ESTADO_EN_PROGRESO]: { badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300", dot: "bg-emerald-500", icon: PlayIcon },
  [ESTADO_EN_PAUSA]:    { badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",   dot: "bg-amber-400",   icon: PauseIcon },
  [ESTADO_FINALIZADO]:  { badge: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300", dot: "bg-indigo-500", icon: CheckCircleIcon },
  [ESTADO_CANCELADO]:   { badge: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",           dot: "bg-red-500",     icon: XCircleIcon },
};

const ESTADO_VISUAL_DEFAULT = {
  badge: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
  dot:   "bg-gray-400",
  icon:  FolderIcon,
};

const getEstadoVisual = (id: number) => ESTADO_VISUAL[id] ?? ESTADO_VISUAL_DEFAULT;

const PRIORIDAD_VISUAL: Record<number, { badge: string }> = {
  [PRIORIDAD_BAJA]:    { badge: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400" },
  [PRIORIDAD_MEDIA]:   { badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  [PRIORIDAD_ALTA]:    { badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" },
  [PRIORIDAD_CRITICA]: { badge: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" },
};

const getPrioridadVisual = (id: number) =>
  PRIORIDAD_VISUAL[id] ?? { badge: "bg-gray-100 text-gray-500" };

// ─── Estado vacío de formulario ───────────────────────────────────────────────

interface FormState {
  codigo:         string;
  nombre:         string;
  descripcion:    string;
  fecha_inicio:   string;
  fecha_fin:      string;
  id_estado:      number;
  id_prioridad:   number;
  id_responsable: number;
}

const FORM_VACIO: FormState = {
  codigo:         "",
  nombre:         "",
  descripcion:    "",
  fecha_inicio:   new Date().toISOString().slice(0, 10),
  fecha_fin:      "",
  id_estado:      ESTADO_PLANEACION,
  id_prioridad:   PRIORIDAD_MEDIA,
  id_responsable: 0,
};

// ─── Modal Crear ──────────────────────────────────────────────────────────────

interface ModalCrearProps {
  abierto:    boolean;
  cargando:   boolean;
  catalogos:  CatalogoResponse;
  onCerrar:   () => void;
  onGuardar:  (data: CrearProyectoRequest) => void;
}

const ModalCrear: React.FC<ModalCrearProps> = ({
  abierto, cargando, catalogos, onCerrar, onGuardar,
}) => {
  const [form, setForm] = useState<FormState>(FORM_VACIO);
  const refPrimero = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (abierto) {
      setForm(FORM_VACIO);
      setTimeout(() => refPrimero.current?.focus(), 80);
    }
  }, [abierto]);

  const set = (campo: keyof FormState, valor: string | number) =>
    setForm((f) => ({ ...f, [campo]: valor }));

  const handleGuardar = () => {
    const req: CrearProyectoRequest = {
      codigo:        form.codigo.trim(),
      nombre:        form.nombre.trim(),
      descripcion:   form.descripcion.trim(),
      fecha_inicio:  form.fecha_inicio,
      id_prioridad:  form.id_prioridad,
      id_responsable: form.id_responsable,
      ...(form.fecha_fin ? { fecha_fin: form.fecha_fin } : {}),
    };
    onGuardar(req);
  };

  const valido =
    form.codigo.trim() &&
    form.nombre.trim() &&
    form.fecha_inicio &&
    form.id_prioridad > 0 &&
    form.id_responsable > 0;

  return (
    <AnimatePresence>
      {abierto && (
        <>
          <motion.div key="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={onCerrar}
          />
          <motion.div key="modal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit   ={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onKeyDown={(e) => { if (e.key === "Escape") onCerrar(); }}
          >
            <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <FolderIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">Nuevo Proyecto</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Se creará en estado Planeación</p>
                  </div>
                </div>
                <button onClick={onCerrar} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>

              {/* Cuerpo */}
              <div className="px-6 pb-6 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-2 gap-3">
                  <Campo label="Código *">
                    <input ref={refPrimero} type="text" value={form.codigo}
                      onChange={(e) => set("codigo", e.target.value)}
                      placeholder="PRY-2026-001" className={estiloInput} />
                  </Campo>
                  <Campo label="Prioridad *">
                    <Selector value={form.id_prioridad} onChange={(v) => set("id_prioridad", v)}
                      placeholder="Selecciona prioridad"
                      opciones={catalogos.prioridades.map((p) => ({ valor: p.id, etiqueta: p.nombre }))} />
                  </Campo>
                </div>

                <Campo label="Nombre del proyecto *">
                  <input type="text" value={form.nombre}
                    onChange={(e) => set("nombre", e.target.value)}
                    placeholder="Ej: Mi Llave Transporte" className={estiloInput} />
                </Campo>

                <Campo label="Descripción">
                  <textarea value={form.descripcion}
                    onChange={(e) => set("descripcion", e.target.value)}
                    placeholder="Describe brevemente el objetivo del proyecto..."
                    rows={3} className={`${estiloInput} resize-none`} />
                </Campo>

                <div className="grid grid-cols-2 gap-3">
                  <Campo label="Fecha de inicio *">
                    <input type="date" value={form.fecha_inicio}
                      onChange={(e) => set("fecha_inicio", e.target.value)}
                      className={estiloInput} />
                  </Campo>
                  <Campo label="Fecha de fin">
                    <input type="date" value={form.fecha_fin}
                      onChange={(e) => set("fecha_fin", e.target.value)}
                      className={estiloInput} />
                  </Campo>
                </div>

                <Campo label="ID del responsable *">
                  <input type="number" value={form.id_responsable || ""}
                    onChange={(e) => set("id_responsable", Number(e.target.value))}
                    placeholder="ID del usuario responsable" className={estiloInput} />
                </Campo>

                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40">
                  <ExclamationTriangleIcon className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-blue-700 dark:text-blue-300 leading-snug">
                    El proyecto se creará en estado <strong>Planeación</strong>. Para avanzar su estado, usa la opción <strong>Editar</strong> desde el listado.
                  </p>
                </div>

                <div className="flex gap-2.5">
                  <button onClick={onCerrar} disabled={cargando} className={estiloBotonSecundario}>Cancelar</button>
                  <button onClick={handleGuardar} disabled={cargando || !valido} className={estiloBotonPrimario}>
                    {cargando ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Creando…</> : "Crear proyecto"}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// ─── Modal Editar ─────────────────────────────────────────────────────────────

interface ModalEditarProps {
  proyecto:  Proyecto | null;
  cargando:  boolean;
  catalogos: CatalogoResponse;
  onCerrar:  () => void;
  onGuardar: (id: number, data: ActualizarProyectoRequest) => void;
}

const ModalEditar: React.FC<ModalEditarProps> = ({
  proyecto, cargando, catalogos, onCerrar, onGuardar,
}) => {
  const [form, setForm] = useState<FormState>(FORM_VACIO);

  useEffect(() => {
    if (proyecto) {
      setForm({
        codigo:         proyecto.codigo,
        nombre:         proyecto.nombre,
        descripcion:    proyecto.descripcion,
        fecha_inicio:   proyecto.fecha_inicio,
        fecha_fin:      proyecto.fecha_fin ?? "",
        id_estado:      proyecto.id_estado,
        id_prioridad:   proyecto.id_prioridad,
        id_responsable: proyecto.id_responsable,
      });
    }
  }, [proyecto]);

  const set = (campo: keyof FormState, valor: string | number) =>
    setForm((f) => ({ ...f, [campo]: valor }));

  const handleGuardar = () => {
    if (!proyecto) return;
    const req: ActualizarProyectoRequest = {
      nombre:         form.nombre.trim(),
      descripcion:    form.descripcion.trim(),
      fecha_inicio:   form.fecha_inicio,
      id_estado:      form.id_estado,
      id_prioridad:   form.id_prioridad,
      id_responsable: form.id_responsable,
      ...(form.fecha_fin ? { fecha_fin: form.fecha_fin } : {}),
    };
    onGuardar(proyecto.id, req);
  };

  const valido =
    form.nombre.trim() &&
    form.fecha_inicio &&
    form.id_estado > 0 &&
    form.id_prioridad > 0 &&
    form.id_responsable > 0;

  return (
    <AnimatePresence>
      {!!proyecto && (
        <>
          <motion.div key="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={onCerrar}
          />
          <motion.div key="modal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit   ={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onKeyDown={(e) => { if (e.key === "Escape") onCerrar(); }}
          >
            <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                    <PencilSquareIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">Editar Proyecto</h2>
                    <p className="text-xs font-mono text-gray-400 dark:text-gray-500 mt-0.5">{proyecto?.codigo}</p>
                  </div>
                </div>
                <button onClick={onCerrar} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="px-6 pb-6 space-y-4 overflow-y-auto">
                <Campo label="Nombre del proyecto *">
                  <input type="text" value={form.nombre}
                    onChange={(e) => set("nombre", e.target.value)}
                    className={estiloInput} />
                </Campo>

                <Campo label="Descripción">
                  <textarea value={form.descripcion}
                    onChange={(e) => set("descripcion", e.target.value)}
                    rows={3} className={`${estiloInput} resize-none`} />
                </Campo>

                <div className="grid grid-cols-2 gap-3">
                  <Campo label="Estado *">
                    <Selector value={form.id_estado} onChange={(v) => set("id_estado", v)}
                      placeholder="Selecciona estado"
                      opciones={catalogos.estados.map((e) => ({ valor: e.id, etiqueta: e.nombre }))} />
                  </Campo>
                  <Campo label="Prioridad *">
                    <Selector value={form.id_prioridad} onChange={(v) => set("id_prioridad", v)}
                      placeholder="Selecciona prioridad"
                      opciones={catalogos.prioridades.map((p) => ({ valor: p.id, etiqueta: p.nombre }))} />
                  </Campo>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Campo label="Fecha de inicio *">
                    <input type="date" value={form.fecha_inicio}
                      onChange={(e) => set("fecha_inicio", e.target.value)}
                      className={estiloInput} />
                  </Campo>
                  <Campo label="Fecha de fin">
                    <input type="date" value={form.fecha_fin}
                      onChange={(e) => set("fecha_fin", e.target.value)}
                      className={estiloInput} />
                  </Campo>
                </div>

                <Campo label="ID del responsable *">
                  <input type="number" value={form.id_responsable || ""}
                    onChange={(e) => set("id_responsable", Number(e.target.value))}
                    className={estiloInput} />
                </Campo>

                <div className="flex gap-2.5">
                  <button onClick={onCerrar} disabled={cargando} className={estiloBotonSecundario}>Cancelar</button>
                  <button onClick={handleGuardar} disabled={cargando || !valido} className={estiloBotonPrimario}>
                    {cargando ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Guardando…</> : "Guardar cambios"}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// ─── Modal Eliminar ───────────────────────────────────────────────────────────

interface ModalEliminarProps {
  proyecto:  Proyecto | null;
  cargando:  boolean;
  onCerrar:  () => void;
  onConfirmar: (id: number) => void;
}

const ModalEliminar: React.FC<ModalEliminarProps> = ({
  proyecto, cargando, onCerrar, onConfirmar,
}) => (
  <AnimatePresence>
    {!!proyecto && (
      <>
        <motion.div key="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={onCerrar}
        />
        <motion.div key="modal"
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1,    y: 0  }}
          exit   ={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden">
            <div className="px-6 pt-6 pb-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <TrashIcon className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">Eliminar Proyecto</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Esta acción no puede deshacerse</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                ¿Estás seguro de que deseas eliminar el proyecto{" "}
                <span className="font-semibold text-gray-900 dark:text-white">{proyecto.nombre}</span>?
              </p>
              <p className="text-xs text-gray-400 mt-1">
                El registro será desactivado y dejará de aparecer en el listado.
              </p>
            </div>
            <div className="px-6 pb-6 flex gap-2.5">
              <button onClick={onCerrar} disabled={cargando} className={estiloBotonSecundario}>Cancelar</button>
              <button onClick={() => onConfirmar(proyecto.id)} disabled={cargando}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                {cargando ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Eliminando…</> : <><TrashIcon className="h-4 w-4" />Eliminar</>}
              </button>
            </div>
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>
);

// ─── Fila de tabla ────────────────────────────────────────────────────────────

interface FilaProyectoProps {
  proyecto:    Proyecto;
  estaActuando: boolean;
  onGestionar: (p: Proyecto) => void;
  onEditar:    (p: Proyecto) => void;
  onEliminar:  (p: Proyecto) => void;
}

const FilaProyecto: React.FC<FilaProyectoProps> = ({
  proyecto, estaActuando, onGestionar, onEditar, onEliminar,
}) => {
  const estadoVisual    = getEstadoVisual(proyecto.id_estado);
  const prioridadVisual = getPrioridadVisual(proyecto.id_prioridad);
  const IconEstado      = estadoVisual.icon;

  return (
    <motion.tr
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors"
    >
      {/* ID */}
      <td className="px-5 py-4 text-xs font-mono text-gray-400 dark:text-gray-500 tabular-nums">
        #{proyecto.id}
      </td>

      {/* Nombre */}
      <td className="px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className={`w-2 h-2 rounded-full shrink-0 ${estadoVisual.dot}`} />
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white leading-snug">
              {proyecto.nombre}
            </p>
            <p className="text-xs font-mono text-gray-400 dark:text-gray-500 mt-0.5">
              {proyecto.codigo}
            </p>
          </div>
        </div>
      </td>

      {/* Estado */}
      <td className="px-5 py-4">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${estadoVisual.badge}`}>
          <IconEstado className="h-3.5 w-3.5" />
          {proyecto.estado}
        </span>
      </td>

      {/* Prioridad */}
      <td className="px-5 py-4">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${prioridadVisual.badge}`}>
          {proyecto.prioridad}
        </span>
      </td>

      {/* Responsable */}
      <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400 tabular-nums">
        #{proyecto.id_responsable}
      </td>

      {/* Acciones */}
      <td className="px-5 py-4">
        <div className="flex items-center gap-1">
          {/* Gestionar — acción principal */}
          <button
            title="Gestionar proyecto"
            onClick={() => onGestionar(proyecto)}
            disabled={estaActuando}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Cog6ToothIcon className="h-3.5 w-3.5" />
            Gestionar
          </button>

          <BotónAcción icon={PencilSquareIcon} label="Editar"    onClick={() => onEditar(proyecto)}   disabled={estaActuando} color="indigo" />
          <BotónAcción icon={TrashIcon}        label="Eliminar"  onClick={() => onEliminar(proyecto)} disabled={estaActuando} color="red"   />
        </div>
      </td>
    </motion.tr>
  );
};

// ─── Componentes pequeños ─────────────────────────────────────────────────────

const BotónAcción: React.FC<{
  icon: React.ElementType; label: string; onClick: () => void;
  disabled: boolean; color: "indigo" | "red";
}> = ({ icon: Icon, label, onClick, disabled, color }) => {
  const colores = {
    indigo: "text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30",
    red:    "text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30",
  };
  return (
    <button title={label} onClick={onClick} disabled={disabled}
      className={`p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${colores[color]}`}>
      <Icon className="h-4 w-4" />
    </button>
  );
};

const Campo: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="space-y-1.5">
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
    {children}
  </div>
);

const Selector: React.FC<{
  value: number; onChange: (v: number) => void;
  placeholder: string; opciones: { valor: number; etiqueta: string }[];
}> = ({ value, onChange, placeholder, opciones }) => (
  <div className="relative">
    <select value={value} onChange={(e) => onChange(Number(e.target.value))}
      className={`${estiloInput} appearance-none pr-8 cursor-pointer`}>
      <option value={0} disabled>{placeholder}</option>
      {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
    </select>
    <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
  </div>
);

// ─── Estilos ──────────────────────────────────────────────────────────────────

const estiloInput =
  "w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 " +
  "bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 " +
  "transition-all placeholder-gray-300 dark:placeholder-gray-600";

const estiloBotonSecundario =
  "flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 " +
  "text-sm font-semibold text-gray-600 dark:text-gray-400 " +
  "hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors " +
  "disabled:opacity-50 disabled:cursor-not-allowed";

const estiloBotonPrimario =
  "flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 " +
  "text-sm font-semibold text-white shadow-sm transition-colors " +
  "disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2";

// ─── Página principal ─────────────────────────────────────────────────────────

const ProyectosPage: React.FC = () => {
  const navigate = useNavigate();

  const [proyectos,   setProyectos]   = useState<Proyecto[]>([]);
  const [catalogos,   setCatalogos]   = useState<CatalogoResponse>({ estados: [], prioridades: [] });
  const [cargando,    setCargando]    = useState(false);
  const [creando,     setCreando]     = useState(false);
  const [editando,    setEditando]    = useState(false);
  const [eliminando,  setEliminando]  = useState(false);
  const [actingId,    setActingId]    = useState<number | null>(null);

  const [modalCrear,    setModalCrear]    = useState(false);
  const [editandoProy,  setEditandoProy]  = useState<Proyecto | null>(null);
  const [eliminandoProy, setEliminandoProy] = useState<Proyecto | null>(null);

  const [filtros, setFiltros] = useState<FiltrosProyecto>({
    id_estado:      0,
    id_prioridad:   0,
    id_responsable: 0,
    busqueda:       "",
  });

  const { toast, showToast, hideToast } = useToast();

  // ── Carga de catálogos ─────────────────────────────────────────────────────
  useEffect(() => {
    GetCatalogosProyectosApi()
      .then(setCatalogos)
      .catch(() => showToast("error", "Error", "No se pudieron cargar los catálogos."));
  }, []);

  // ── Carga del listado ──────────────────────────────────────────────────────
  const cargarProyectos = useCallback(async (f?: Partial<FiltrosProyecto>) => {
    try {
      setCargando(true);
      const data = await GetProyectosApi(f ?? filtros);
      setProyectos(data);
    } catch {
      showToast("error", "Error", "No se pudieron cargar los proyectos.");
    } finally {
      setCargando(false);
    }
  }, [filtros]);

  useEffect(() => { cargarProyectos(); }, [cargarProyectos]);

  const handleFiltroChange = (parcial: Partial<FiltrosProyecto>) => {
    const siguiente = { ...filtros, ...parcial };
    setFiltros(siguiente);
    cargarProyectos(siguiente);
  };

  // ── Crear ──────────────────────────────────────────────────────────────────
  const handleCrear = async (data: CrearProyectoRequest) => {
    try {
      setCreando(true);
      await CrearProyectoApi(data);
      setModalCrear(false);
      showToast("success", "¡Creado!", `Proyecto ${data.codigo} registrado exitosamente.`);
      await cargarProyectos();
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo crear el proyecto.");
    } finally {
      setCreando(false);
    }
  };

  // ── Actualizar ─────────────────────────────────────────────────────────────
  const handleActualizar = async (id: number, data: ActualizarProyectoRequest) => {
    try {
      setEditando(true);
      setActingId(id);
      await ActualizarProyectoApi(id, data);
      setEditandoProy(null);
      showToast("success", "¡Actualizado!", "Los cambios fueron guardados.");
      await cargarProyectos();
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo actualizar el proyecto.");
    } finally {
      setEditando(false);
      setActingId(null);
    }
  };

  // ── Eliminar ───────────────────────────────────────────────────────────────
  const handleEliminar = async (id: number) => {
    try {
      setEliminando(true);
      setActingId(id);
      await EliminarProyectoApi(id);
      setEliminandoProy(null);
      showToast("success", "Eliminado", "El proyecto fue eliminado correctamente.");
      await cargarProyectos();
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo eliminar el proyecto.");
    } finally {
      setEliminando(false);
      setActingId(null);
    }
  };

  // ── Stats ──────────────────────────────────────────────────────────────────
  const enProgreso = proyectos.filter((p) => p.id_estado === ESTADO_EN_PROGRESO).length;
  const planeacion = proyectos.filter((p) => p.id_estado === ESTADO_PLANEACION).length;
  const criticos   = proyectos.filter((p) => p.id_prioridad === PRIORIDAD_CRITICA).length;

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
        message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <ModalCrear   abierto={modalCrear}    cargando={creando}   catalogos={catalogos} onCerrar={() => setModalCrear(false)}     onGuardar={handleCrear} />
      <ModalEditar  proyecto={editandoProy} cargando={editando}  catalogos={catalogos} onCerrar={() => setEditandoProy(null)}    onGuardar={handleActualizar} />
      <ModalEliminar proyecto={eliminandoProy} cargando={eliminando} onCerrar={() => setEliminandoProy(null)} onConfirmar={handleEliminar} />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        <PageHeader
          title="Proyectos"
          subtitle="Gestiona los proyectos internos de la organización"
          actions={[{
            label:   "Nuevo proyecto",
            icon:    PlusIcon,
            onClick: () => setModalCrear(true),
            variant: "primary",
          }]}
        />

        {/* Cards de resumen */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[
            { label: "Total",       value: String(proyectos.length), color: "text-gray-900 dark:text-white",           sub: null },
            { label: "En Progreso", value: String(enProgreso),       color: "text-emerald-600 dark:text-emerald-400",  sub: null },
            { label: "Planeación",  value: String(planeacion),       color: "text-blue-600 dark:text-blue-400",        sub: null },
            { label: "Críticos",    value: String(criticos),         color: "text-red-600 dark:text-red-400",          sub: criticos > 0 ? "Requieren atención" : null },
          ].map((c, i) => (
            <motion.div key={c.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="px-5 py-4">
                <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{c.label}</p>
                <p className={`text-3xl font-bold mt-1 tabular-nums ${c.color}`}>{c.value}</p>
                {c.sub && <p className="text-xs text-red-500 mt-1">{c.sub}</p>}
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tabla */}
        <Card className="overflow-hidden">

          {/* Filtros */}
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input type="text" value={filtros.busqueda}
                  onChange={(e) => handleFiltroChange({ busqueda: e.target.value })}
                  placeholder="Buscar por nombre o código…"
                  className={`${estiloInput} pl-9`} />
              </div>
              <div className="relative min-w-[150px]">
                <select value={filtros.id_estado}
                  onChange={(e) => handleFiltroChange({ id_estado: Number(e.target.value) })}
                  className={`${estiloInput} appearance-none pr-8 cursor-pointer`}>
                  <option value={0}>Todos los estados</option>
                  {catalogos.estados.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              </div>
              <div className="relative min-w-[150px]">
                <select value={filtros.id_prioridad}
                  onChange={(e) => handleFiltroChange({ id_prioridad: Number(e.target.value) })}
                  className={`${estiloInput} appearance-none pr-8 cursor-pointer`}>
                  <option value={0}>Todas las prioridades</option>
                  {catalogos.prioridades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/60">
                  {["ID", "Nombre", "Estado", "Prioridad", "Responsable", "Acciones"].map((h) => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cargando && (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
                        <p className="text-sm text-gray-400">Cargando proyectos…</p>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && proyectos.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                          <FolderIcon className="h-6 w-6 text-gray-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">No hay proyectos registrados</p>
                          <p className="text-xs text-gray-400 mt-0.5">Crea el primer proyecto para comenzar.</p>
                        </div>
                        <button onClick={() => setModalCrear(true)}
                          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors">
                          <PlusIcon className="h-4 w-4" />
                          Nuevo proyecto
                        </button>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && proyectos.map((p) => (
                  <FilaProyecto
                    key={p.id}
                    proyecto={p}
                    estaActuando={actingId === p.id}
                    onGestionar={(p) => navigate(`/organizacion/proyectos/${p.id}/gestion`)}
                    onEditar={(p)    => setEditandoProy(p)}
                    onEliminar={(p)  => setEliminandoProy(p)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {proyectos.length > 0 && (
            <div className="px-6 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {proyectos.length} proyecto{proyectos.length !== 1 ? "s" : ""} encontrado{proyectos.length !== 1 ? "s" : ""}.
              </p>
            </div>
          )}
        </Card>
      </motion.div>
    </>
  );
};

export default ProyectosPage;