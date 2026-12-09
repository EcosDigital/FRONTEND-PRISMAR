import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import MDEditor from "@uiw/react-md-editor";
import {
  ArrowLeftIcon,
  UserGroupIcon,
  BookOpenIcon,
  PlusIcon,
  XMarkIcon,
  TrashIcon,
  PencilSquareIcon,
  ChevronDownIcon,
  CalendarDaysIcon,
  PaperClipIcon,
  UserIcon,
  BuildingOfficeIcon,
  EnvelopeIcon,
  PhoneIcon,
  ChatBubbleLeftIcon,
  DocumentArrowUpIcon,
  ExclamationTriangleIcon,
  FolderIcon
} from "@heroicons/react/24/outline";

import Toast, { useToast } from "@/shared/components/common/toast";
import Card                from "@/shared/components/ui/Card";

import {
  ActualizarParteInteresadaApi,
  CrearComentarioApi,
  CrearEvidenciaApi,
  CrearParteInteresadaApi,
  EliminarEvidenciaApi,
  EliminarParteInteresadaApi,
  GetBitacoraApi,
  GetPartesInteresadasApi,
  GetProyectoByIdApi,
} from "../api";
import {
  ActualizarParteInteresadaRequest,
  Comentario,
  CrearComentarioRequest,
  CrearEvidenciaRequest,
  CrearParteInteresadaRequest,
  Evidencia,
  ParteInteresada,
  Proyecto,
} from "../types";

// ─── Tipos de acción del selector principal ───────────────────────────────────

type AccionActiva = "partes-interesadas" | "bitacora";

// ─── Modal: Parte Interesada ──────────────────────────────────────────────────

interface ModalParteProps {
  abierto:    boolean;
  cargando:   boolean;
  edicion:    ParteInteresada | null;  // null = crear, objeto = editar
  idProyecto: number;
  onCerrar:   () => void;
  onGuardar:  (data: CrearParteInteresadaRequest | ActualizarParteInteresadaRequest) => void;
}

const ModalParte: React.FC<ModalParteProps> = ({
  abierto, cargando, edicion, onCerrar, onGuardar,
}) => {
  const [form, setForm] = useState({ nombre: "", rol: "", organizacion: "", correo: "", telefono: "", observaciones: "" });
  const refPrimero = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (abierto) {
      setForm(edicion
        ? { nombre: edicion.nombre, rol: edicion.rol, organizacion: edicion.organizacion, correo: edicion.correo, telefono: edicion.telefono, observaciones: edicion.observaciones }
        : { nombre: "", rol: "", organizacion: "", correo: "", telefono: "", observaciones: "" }
      );
      setTimeout(() => refPrimero.current?.focus(), 80);
    }
  }, [abierto, edicion]);

  const set = (campo: string, valor: string) => setForm((f) => ({ ...f, [campo]: valor }));
  const valido = form.nombre.trim().length > 0;

  return (
    <AnimatePresence>
      {abierto && (
        <>
          <motion.div key="ov" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onCerrar} />
          <motion.div key="mo"
            initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onKeyDown={(e) => { if (e.key === "Escape") onCerrar(); }}
          >
            <div className="w-full max-w-lg bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    <UserGroupIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    {edicion ? "Editar parte interesada" : "Nueva parte interesada"}
                  </h2>
                </div>
                <button onClick={onCerrar} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="px-6 pb-6 space-y-3 overflow-y-auto">
                <Campo label="Nombre *">
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input ref={refPrimero} type="text" value={form.nombre}
                      onChange={(e) => set("nombre", e.target.value)}
                      placeholder="Nombre completo" className={`${estiloInput} pl-9`} />
                  </div>
                </Campo>

                <div className="grid grid-cols-2 gap-3">
                  <Campo label="Rol">
                    <input type="text" value={form.rol} onChange={(e) => set("rol", e.target.value)}
                      placeholder="Ej: Patrocinador" className={estiloInput} />
                  </Campo>
                  <Campo label="Organización">
                    <div className="relative">
                      <BuildingOfficeIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input type="text" value={form.organizacion} onChange={(e) => set("organizacion", e.target.value)}
                        placeholder="Empresa o área" className={`${estiloInput} pl-9`} />
                    </div>
                  </Campo>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Campo label="Correo">
                    <div className="relative">
                      <EnvelopeIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input type="email" value={form.correo} onChange={(e) => set("correo", e.target.value)}
                        placeholder="correo@ejemplo.com" className={`${estiloInput} pl-9`} />
                    </div>
                  </Campo>
                  <Campo label="Teléfono">
                    <div className="relative">
                      <PhoneIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input type="text" value={form.telefono} onChange={(e) => set("telefono", e.target.value)}
                        placeholder="+57 300 0000000" className={`${estiloInput} pl-9`} />
                    </div>
                  </Campo>
                </div>

                <Campo label="Observaciones">
                  <textarea value={form.observaciones} onChange={(e) => set("observaciones", e.target.value)}
                    rows={3} placeholder="Notas adicionales sobre esta parte interesada…"
                    className={`${estiloInput} resize-none`} />
                </Campo>

                <div className="flex gap-2.5 pt-1">
                  <button onClick={onCerrar} disabled={cargando} className={estiloBotonSecundario}>Cancelar</button>
                  <button onClick={() => onGuardar(form)} disabled={cargando || !valido} className={estiloBotonPrimario}>
                    {cargando ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />{edicion ? "Guardando…" : "Registrando…"}</> : edicion ? "Guardar cambios" : "Registrar"}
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

// ─── Modal: Comentario con editor Markdown ────────────────────────────────────

interface ModalComentarioProps {
  abierto:    boolean;
  cargando:   boolean;
  idProyecto: number;
  onCerrar:   () => void;
  onGuardar:  (data: CrearComentarioRequest) => void;
}

const ModalComentario: React.FC<ModalComentarioProps> = ({
  abierto, cargando, idProyecto, onCerrar, onGuardar,
}) => {
  const [fecha,     setFecha]     = useState(new Date().toISOString().slice(0, 10));
  const [contenido, setContenido] = useState("");

  useEffect(() => {
    if (abierto) {
      setFecha(new Date().toISOString().slice(0, 10));
      setContenido("");
    }
  }, [abierto]);

  const valido = fecha && contenido.trim().length > 0;

  return (
    <AnimatePresence>
      {abierto && (
        <>
          <motion.div key="ov" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onCerrar} />
          <motion.div key="mo"
            initial={{ opacity: 0, scale: 0.97, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onKeyDown={(e) => { if (e.key === "Escape") onCerrar(); }}
          >
            <div className="w-full max-w-3xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden max-h-[92vh] flex flex-col">
              <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <ChatBubbleLeftIcon className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">Registrar comentario</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Soporta formato Markdown</p>
                  </div>
                </div>
                <button onClick={onCerrar} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="px-6 pb-6 space-y-4 overflow-y-auto flex flex-col flex-1">
                <Campo label="Fecha de la actividad *">
                  <div className="relative max-w-xs">
                    <CalendarDaysIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)}
                      className={`${estiloInput} pl-9`} />
                  </div>
                </Campo>

                {/* Editor Markdown */}
                <div className="flex-1 flex flex-col space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Comentario *
                    <span className="ml-2 text-xs font-normal text-gray-400">
                      Puedes usar **negrita**, `código`, listas, tablas y bloques de código
                    </span>
                  </label>
                  <div data-color-mode="auto" className="flex-1">
                    <MDEditor
                      value={contenido}
                      onChange={(v) => setContenido(v ?? "")}
                      height={300}
                      preview="live"
                      hideToolbar={false}
                      visibleDragbar={false}
                      textareaProps={{ placeholder: "Describe el evento o actividad...\n\nEjemplos:\n**Acuerdos:** Se aprobó el presupuesto\n\n```json\n{ \"estado\": \"aprobado\" }\n```" }}
                    />
                  </div>
                </div>

                {/* Nota informativa */}
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/40">
                  <ExclamationTriangleIcon className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-amber-700 dark:text-amber-300 leading-snug">
                    Los comentarios de la bitácora son <strong>permanentes</strong>. Una vez registrado, no puede eliminarse para garantizar la trazabilidad del proyecto.
                  </p>
                </div>

                <div className="flex gap-2.5">
                  <button onClick={onCerrar} disabled={cargando} className={estiloBotonSecundario}>Cancelar</button>
                  <button
                    onClick={() => onGuardar({ id_proyecto: idProyecto, fecha_actividad: fecha, comentario: contenido })}
                    disabled={cargando || !valido}
                    className={estiloBotonPrimario}
                  >
                    {cargando ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Registrando…</> : "Registrar comentario"}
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

// ─── Modal: Evidencia ─────────────────────────────────────────────────────────

const TIPOS_EVIDENCIA = [
  { valor: 1, etiqueta: "Imagen" },
  { valor: 2, etiqueta: "Audio" },
  { valor: 3, etiqueta: "Video" },
  { valor: 4, etiqueta: "Documento" },
  { valor: 5, etiqueta: "PDF" },
  { valor: 6, etiqueta: "Archivo General" },
];

interface ModalEvidenciaProps {
  comentario: Comentario | null;
  cargando:   boolean;
  onCerrar:   () => void;
  onGuardar:  (idComentario: number, data: CrearEvidenciaRequest) => void;
}

const ModalEvidencia: React.FC<ModalEvidenciaProps> = ({
  comentario, cargando, onCerrar, onGuardar,
}) => {
  const [form, setForm] = useState({ nombre_archivo: "", ruta_archivo: "", id_tipo: 0 });
  const set = (campo: string, valor: string | number) => setForm((f) => ({ ...f, [campo]: valor }));
  const valido = form.nombre_archivo.trim() && form.ruta_archivo.trim() && form.id_tipo > 0;

  useEffect(() => {
    if (comentario) setForm({ nombre_archivo: "", ruta_archivo: "", id_tipo: 0 });
  }, [comentario]);

  return (
    <AnimatePresence>
      {!!comentario && (
        <>
          <motion.div key="ov" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onCerrar} />
          <motion.div key="mo"
            initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden">
              <div className="flex items-center justify-between px-6 pt-6 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center">
                    <PaperClipIcon className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                  </div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">Adjuntar evidencia</h2>
                </div>
                <button onClick={onCerrar} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="px-6 pb-6 space-y-3">
                <Campo label="Tipo de evidencia *">
                  <div className="relative">
                    <select value={form.id_tipo} onChange={(e) => set("id_tipo", Number(e.target.value))}
                      className={`${estiloInput} appearance-none pr-8 cursor-pointer`}>
                      <option value={0} disabled>Selecciona el tipo</option>
                      {TIPOS_EVIDENCIA.map((t) => <option key={t.valor} value={t.valor}>{t.etiqueta}</option>)}
                    </select>
                    <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                  </div>
                </Campo>

                <Campo label="Nombre del archivo *">
                  <div className="relative">
                    <DocumentArrowUpIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input type="text" value={form.nombre_archivo} onChange={(e) => set("nombre_archivo", e.target.value)}
                      placeholder="Ej: captura-integracion.png" className={`${estiloInput} pl-9`} />
                  </div>
                </Campo>

                <Campo label="Ruta o URL del archivo *">
                  <input type="text" value={form.ruta_archivo} onChange={(e) => set("ruta_archivo", e.target.value)}
                    placeholder="Ej: /uploads/2026/06/captura.png" className={estiloInput} />
                </Campo>

                <div className="flex gap-2.5 pt-1">
                  <button onClick={onCerrar} disabled={cargando} className={estiloBotonSecundario}>Cancelar</button>
                  <button
                    onClick={() => onGuardar(comentario.id, { id_comentario: comentario.id, nombre_archivo: form.nombre_archivo, ruta_archivo: form.ruta_archivo, id_tipo: form.id_tipo })}
                    disabled={cargando || !valido} className={estiloBotonPrimario}>
                    {cargando ? <><span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />Adjuntando…</> : "Adjuntar"}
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

// ─── Card de comentario con markdown rendered ─────────────────────────────────

interface CardComentarioProps {
  comentario:    Comentario;
  onAdjuntar:    (c: Comentario) => void;
  onEliminarEv:  (idComentario: number, ev: Evidencia) => void;
  eliminandoEvId: number | null;
}

const CardComentario: React.FC<CardComentarioProps> = ({
  comentario, onAdjuntar, onEliminarEv, eliminandoEvId,
}) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25 }}
    className="relative pl-8"
  >
    {/* Línea de timeline + punto */}
    <div className="absolute left-2.5 top-0 bottom-0 w-px bg-gradient-to-b from-green-300 via-gray-200 to-transparent dark:from-green-700 dark:via-gray-700" />
    <div className="absolute left-0 top-5 w-5 h-5 rounded-full bg-white dark:bg-gray-900 border-2 border-green-500 flex items-center justify-center shadow-sm">
      <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
    </div>

    <div className="rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden">
      {/* Header del comentario */}
      <div className="px-5 py-3 bg-gradient-to-r from-green-50/80 to-transparent dark:from-green-900/15 dark:to-transparent border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-green-100 dark:bg-green-900/40 flex items-center justify-center">
            <CalendarDaysIcon className="h-4 w-4 text-green-600 dark:text-green-400" />
          </div>
          <span className="text-sm font-bold text-gray-800 dark:text-gray-200">
            {comentario.fecha_actividad}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400">Registrado: {comentario.creado_en}</span>
          <button
            onClick={() => onAdjuntar(comentario)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20 hover:bg-teal-100 dark:hover:bg-teal-900/40 transition-colors"
          >
            <PaperClipIcon className="h-3.5 w-3.5" />
            Adjuntar
          </button>
        </div>
      </div>

      {/* Contenido renderizado como Markdown */}
      <div className="px-5 py-4">
        <div
          data-color-mode="auto"
          className="prose prose-sm dark:prose-invert max-w-none
            prose-headings:font-bold prose-headings:text-gray-900 dark:prose-headings:text-white
            prose-p:text-gray-700 dark:prose-p:text-gray-300
            prose-code:bg-gray-100 dark:prose-code:bg-gray-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-pink-600 dark:prose-code:text-pink-400
            prose-pre:bg-gray-900 dark:prose-pre:bg-gray-950 prose-pre:rounded-xl prose-pre:shadow-inner
            prose-blockquote:border-l-green-400 prose-blockquote:bg-green-50/50 dark:prose-blockquote:bg-green-900/10 prose-blockquote:py-0.5 prose-blockquote:text-gray-500
            prose-a:text-blue-600 dark:prose-a:text-blue-400
            prose-table:text-xs prose-th:bg-gray-50 dark:prose-th:bg-gray-800"
        >
          <ReactMarkdown>{comentario.comentario}</ReactMarkdown>
        </div>
      </div>

      {/* Evidencias */}
      {comentario.evidencias.length > 0 && (
        <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30">
          <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <PaperClipIcon className="h-3 w-3" />
            Evidencias · {comentario.evidencias.length}
          </p>
          <div className="flex flex-wrap gap-2">
            {comentario.evidencias.map((ev) => (
              <div key={ev.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-400 shadow-sm hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 transition-all group"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400 shrink-0" />
                <span className="font-semibold text-gray-700 dark:text-gray-300">{ev.nombre_archivo}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-[10px] text-gray-500 dark:text-gray-400">{ev.tipo_evidencia}</span>
                <button
                  title="Eliminar evidencia"
                  onClick={() => onEliminarEv(comentario.id, ev)}
                  disabled={eliminandoEvId === ev.id}
                  className="ml-0.5 p-0.5 rounded text-gray-300 hover:text-red-500 dark:hover:text-red-400 transition-colors disabled:opacity-40"
                >
                  <XMarkIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  </motion.div>
);

// ─── Card de parte interesada ─────────────────────────────────────────────────

interface CardParteProps {
  parte:     ParteInteresada;
  cargando:  boolean;
  onEditar:  (p: ParteInteresada) => void;
  onEliminar:(p: ParteInteresada) => void;
}

const CardParte: React.FC<CardParteProps> = ({ parte, cargando, onEditar, onEliminar }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25 }}
    whileHover={{ y: -3 }}
    className="group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-lg hover:shadow-purple-500/5 transition-shadow duration-200"
  >
    {/* Acento superior */}
    <div className="h-1 w-full bg-gradient-to-r from-purple-500 to-indigo-500 opacity-70" />

    <div className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shrink-0 shadow-md shadow-purple-500/20">
            <span className="text-sm font-bold text-white">
              {parte.nombre.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{parte.nombre}</p>
            {parte.rol && (
              <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                {parte.rol}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button title="Editar" onClick={() => onEditar(parte)} disabled={cargando}
            className="p-1.5 rounded-lg text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors disabled:opacity-40">
            <PencilSquareIcon className="h-4 w-4" />
          </button>
          <button title="Eliminar" onClick={() => onEliminar(parte)} disabled={cargando}
            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors disabled:opacity-40">
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {parte.organizacion && <InfoItem icon={BuildingOfficeIcon} valor={parte.organizacion} />}
        {parte.correo       && <InfoItem icon={EnvelopeIcon}       valor={parte.correo} />}
        {parte.telefono     && <InfoItem icon={PhoneIcon}          valor={parte.telefono} />}
      </div>

      {parte.observaciones && (
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 leading-relaxed border-t border-gray-100 dark:border-gray-800 pt-3">
          {parte.observaciones}
        </p>
      )}
    </div>
  </motion.div>
);

const InfoItem: React.FC<{ icon: React.ElementType; valor: string }> = ({ icon: Icon, valor }) => (
  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 truncate">
    <div className="w-6 h-6 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center shrink-0">
      <Icon className="h-3.5 w-3.5 text-gray-400" />
    </div>
    <span className="truncate">{valor}</span>
  </div>
);

// ─── Componentes pequeños compartidos ─────────────────────────────────────────

const Campo: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="space-y-1.5">
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
    {children}
  </div>
);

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

// ─── Página de gestión ────────────────────────────────────────────────────────

const GestionProyectoPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const idProyecto = Number(id);

  const [proyecto,   setProyecto]   = useState<Proyecto | null>(null);
  const [partes,     setPartes]     = useState<ParteInteresada[]>([]);
  const [bitacora,   setBitacora]   = useState<Comentario[]>([]);
  const [cargando,   setCargando]   = useState(true);
  const [accion,     setAccion]     = useState<AccionActiva>("bitacora");

  // Estados de operación
  const [guardandoParte,    setGuardandoParte]    = useState(false);
  const [guardandoComentario, setGuardandoComentario] = useState(false);
  const [guardandoEvidencia,  setGuardandoEvidencia]  = useState(false);
  const [eliminandoParte,   setEliminandoParte]   = useState(false);
  const [eliminandoEvId,    setEliminandoEvId]    = useState<number | null>(null);

  // Modales
  const [modalParte,       setModalParte]       = useState(false);
  const [editandoParte,    setEditandoParte]    = useState<ParteInteresada | null>(null);
  const [modalComentario,  setModalComentario]  = useState(false);
  const [comentarioParaEv, setComentarioParaEv] = useState<Comentario | null>(null);

  const { toast, showToast, hideToast } = useToast();

  // ── Carga inicial ──────────────────────────────────────────────────────────
  const cargarTodo = useCallback(async () => {
    try {
      setCargando(true);
      const [proy, pts, bit] = await Promise.all([
        GetProyectoByIdApi(idProyecto),
        GetPartesInteresadasApi(idProyecto),
        GetBitacoraApi(idProyecto),
      ]);
      setProyecto(proy);
      setPartes(pts);
      setBitacora(bit);
    } catch {
      showToast("error", "Error", "No se pudo cargar la información del proyecto.");
    } finally {
      setCargando(false);
    }
  }, [idProyecto]);

  useEffect(() => { cargarTodo(); }, [cargarTodo]);

  // ── Partes interesadas ─────────────────────────────────────────────────────
  const handleGuardarParte = async (data: CrearParteInteresadaRequest | ActualizarParteInteresadaRequest) => {
    try {
      setGuardandoParte(true);
      if (editandoParte) {
        await ActualizarParteInteresadaApi(idProyecto, editandoParte.id, data as ActualizarParteInteresadaRequest);
        showToast("success", "¡Actualizado!", "Parte interesada actualizada.");
      } else {
        await CrearParteInteresadaApi(idProyecto, { ...data, id_proyecto: idProyecto } as CrearParteInteresadaRequest);
        showToast("success", "¡Registrado!", "Parte interesada registrada.");
      }
      setModalParte(false);
      setEditandoParte(null);
      const pts = await GetPartesInteresadasApi(idProyecto);
      setPartes(pts);
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo guardar.");
    } finally {
      setGuardandoParte(false);
    }
  };

  const handleEliminarParte = async (parte: ParteInteresada) => {
    if (!confirm(`¿Eliminar a ${parte.nombre} de las partes interesadas?`)) return;
    try {
      setEliminandoParte(true);
      await EliminarParteInteresadaApi(idProyecto, parte.id);
      showToast("success", "Eliminado", "Parte interesada eliminada.");
      const pts = await GetPartesInteresadasApi(idProyecto);
      setPartes(pts);
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo eliminar.");
    } finally {
      setEliminandoParte(false);
    }
  };

  // ── Comentarios ────────────────────────────────────────────────────────────
  const handleGuardarComentario = async (data: CrearComentarioRequest) => {
    try {
      setGuardandoComentario(true);
      await CrearComentarioApi(idProyecto, data);
      setModalComentario(false);
      showToast("success", "¡Registrado!", "Comentario añadido a la bitácora.");
      const bit = await GetBitacoraApi(idProyecto);
      setBitacora(bit);
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo registrar el comentario.");
    } finally {
      setGuardandoComentario(false);
    }
  };

  // ── Evidencias ─────────────────────────────────────────────────────────────
  const handleGuardarEvidencia = async (idComentario: number, data: CrearEvidenciaRequest) => {
    try {
      setGuardandoEvidencia(true);
      await CrearEvidenciaApi(idProyecto, idComentario, data);
      setComentarioParaEv(null);
      showToast("success", "¡Adjuntado!", "Evidencia registrada correctamente.");
      const bit = await GetBitacoraApi(idProyecto);
      setBitacora(bit);
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo adjuntar la evidencia.");
    } finally {
      setGuardandoEvidencia(false);
    }
  };

  const handleEliminarEvidencia = async (idComentario: number, ev: Evidencia) => {
    if (!confirm(`¿Eliminar la evidencia "${ev.nombre_archivo}"?`)) return;
    try {
      setEliminandoEvId(ev.id);
      await EliminarEvidenciaApi(idProyecto, idComentario, ev.id);
      showToast("success", "Eliminada", "Evidencia eliminada.");
      const bit = await GetBitacoraApi(idProyecto);
      setBitacora(bit);
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo eliminar la evidencia.");
    } finally {
      setEliminandoEvId(null);
    }
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (cargando) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
        <p className="text-sm text-gray-400">Cargando proyecto…</p>
      </div>
    );
  }

  if (!proyecto) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Proyecto no encontrado.</p>
        <button onClick={() => navigate("/organizacion/proyectos")}
          className="text-sm text-blue-600 hover:underline">
          Volver al listado
        </button>
      </div>
    );
  }

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
        message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <ModalParte
        abierto={modalParte || !!editandoParte}
        cargando={guardandoParte}
        edicion={editandoParte}
        idProyecto={idProyecto}
        onCerrar={() => { setModalParte(false); setEditandoParte(null); }}
        onGuardar={handleGuardarParte}
      />

      <ModalComentario
        abierto={modalComentario}
        cargando={guardandoComentario}
        idProyecto={idProyecto}
        onCerrar={() => setModalComentario(false)}
        onGuardar={handleGuardarComentario}
      />

      <ModalEvidencia
        comentario={comentarioParaEv}
        cargando={guardandoEvidencia}
        onCerrar={() => setComentarioParaEv(null)}
        onGuardar={handleGuardarEvidencia}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-8 pb-12"
      >
        {/* Botón volver */}
        <button
          onClick={() => navigate("/organizacion/proyectos")}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors group"
        >
          <ArrowLeftIcon className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
          Volver a proyectos
        </button>

        {/* ── Hero del proyecto con gradiente y profundidad ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 shadow-xl shadow-slate-900/20 dark:shadow-black/40"
        >
          {/* Patrón decorativo de fondo */}
          <div className="absolute inset-0 opacity-[0.07]">
            <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white blur-3xl" />
            <div className="absolute -bottom-32 -left-16 w-80 h-80 rounded-full bg-slate-400 blur-3xl" />
          </div>

          <div className="relative px-7 py-7">
            {/* Fila superior: icono + título + badges */}
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center shrink-0 shadow-lg">
                <FolderIcon className="h-7 w-7 text-white" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-mono font-semibold text-white/70 tracking-wider">
                    {proyecto.codigo}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-white leading-tight">
                  {proyecto.nombre}
                </h1>

                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-sm text-white border border-white/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    {proyecto.estado}
                  </span>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-sm text-white border border-white/20">
                    Prioridad {proyecto.prioridad}
                  </span>
                </div>
              </div>
            </div>

            {/* Descripción */}
            {proyecto.descripcion && (
              <p className="text-sm text-white/85 mt-5 leading-relaxed max-w-3xl">
                {proyecto.descripcion}
              </p>
            )}

            {/* Métricas en tarjetas glassmorphism */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
              {[
                { label: "Inicio",      value: proyecto.fecha_inicio,               icon: CalendarDaysIcon },
                { label: "Fin",         value: proyecto.fecha_fin ?? "Sin definir", icon: CalendarDaysIcon },
                { label: "Responsable", value: `#${proyecto.id_responsable}`,       icon: UserIcon },
                { label: "Actualizado", value: proyecto.actualizado_en,             icon: BookOpenIcon },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.label} className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 px-4 py-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Icon className="h-3.5 w-3.5 text-white/60" />
                      <p className="text-[10px] font-semibold text-white/60 uppercase tracking-wider">{m.label}</p>
                    </div>
                    <p className="text-sm font-bold text-white truncate">{m.value}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* ── Selector de acción tipo segmented control ── */}
        <div className="flex justify-center">
          <div className="inline-flex p-1.5 rounded-2xl bg-gray-100 dark:bg-gray-800/80 shadow-inner gap-1.5">
            <TabAccion
              activo={accion === "bitacora"}
              icon={BookOpenIcon}
              etiqueta="Bitácora"
              contador={bitacora.length}
              colorActivo="bg-green-600 shadow-green-500/30"
              onClick={() => setAccion("bitacora")}
            />
            <TabAccion
              activo={accion === "partes-interesadas"}
              icon={UserGroupIcon}
              etiqueta="Partes interesadas"
              contador={partes.length}
              colorActivo="bg-purple-600 shadow-purple-500/30"
              onClick={() => setAccion("partes-interesadas")}
            />
          </div>
        </div>

        {/* ── Panel: Bitácora ── */}
        <AnimatePresence mode="wait">
          {accion === "bitacora" && (
            <motion.div key="bitacora" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <BookOpenIcon className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">Bitácora del proyecto</h3>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Historial cronológico de eventos</p>
                  </div>
                </div>
                <button
                  onClick={() => setModalComentario(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-sm font-semibold text-white shadow-md shadow-green-500/25 hover:shadow-lg hover:shadow-green-500/30 transition-all"
                >
                  <PlusIcon className="h-4 w-4" />
                  Registrar comentario
                </button>
              </div>

              {bitacora.length === 0 ? (
                <Card className="py-14 flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                    <BookOpenIcon className="h-6 w-6 text-gray-400" />
                  </div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">La bitácora está vacía</p>
                  <p className="text-xs text-gray-400">Registra el primer comentario para comenzar el historial.</p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {bitacora.map((c) => (
                    <CardComentario
                      key={c.id}
                      comentario={c}
                      onAdjuntar={(c) => setComentarioParaEv(c)}
                      onEliminarEv={handleEliminarEvidencia}
                      eliminandoEvId={eliminandoEvId}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── Panel: Partes interesadas ── */}
          {accion === "partes-interesadas" && (
            <motion.div key="partes" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    <UserGroupIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">Partes interesadas</h3>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Stakeholders asociados al proyecto</p>
                  </div>
                </div>
                <button
                  onClick={() => { setEditandoParte(null); setModalParte(true); }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-sm font-semibold text-white shadow-md shadow-purple-500/25 hover:shadow-lg hover:shadow-purple-500/30 transition-all"
                >
                  <PlusIcon className="h-4 w-4" />
                  Registrar parte interesada
                </button>
              </div>

              {partes.length === 0 ? (
                <Card className="py-14 flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                    <UserGroupIcon className="h-6 w-6 text-gray-400" />
                  </div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Sin partes interesadas</p>
                  <p className="text-xs text-gray-400">Registra los stakeholders del proyecto.</p>
                </Card>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {partes.map((p) => (
                    <CardParte
                      key={p.id}
                      parte={p}
                      cargando={eliminandoParte}
                      onEditar={(p) => { setEditandoParte(p); setModalParte(true); }}
                      onEliminar={handleEliminarParte}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
};

// ─── Tab de selección de acción (segmented control) ───────────────────────────

const TabAccion: React.FC<{
  activo: boolean;
  icon: React.ElementType;
  etiqueta: string;
  contador: number;
  colorActivo: string;
  onClick: () => void;
}> = ({ activo, icon: Icon, etiqueta, contador, colorActivo, onClick }) => (
  <button
    onClick={onClick}
    className={`relative inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
      activo
        ? `${colorActivo} text-white shadow-lg`
        : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
    }`}
  >
    <Icon className="h-4 w-4" />
    {etiqueta}
    <span
      className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold ${
        activo
          ? "bg-white/25 text-white"
          : "bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
      }`}
    >
      {contador}
    </span>
  </button>
);

export default GestionProyectoPage;