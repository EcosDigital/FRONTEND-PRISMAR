import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  DocumentTextIcon,
  XMarkIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  EyeIcon,
  CheckBadgeIcon,
  ClockIcon,
  ArchiveBoxXMarkIcon,
  DocumentMagnifyingGlassIcon,
  ExclamationTriangleIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";

import Toast, { useToast } from "@/shared/components/common/toast";
import PageHeader          from "@/shared/components/common/pageHeader";
import Card                from "@/shared/components/ui/Card";

import {
  CreateSOPApi,
  DeleteSOPApi,
  GetCatalogosSOPApi,
  GetSOPsApi,
  UpdateSOPApi,
} from "../api";
import {
  CatalogoResponse,
  CreateSOPRequest,
  SOP,
  SOPFilters,
  ESTADO_DRAFT,
  ESTADO_REVIEW,
  ESTADO_APPROVED,
  ESTADO_OBSOLETE,
  UpdateSOPRequest,
} from "../type";

// ─── Constantes de presentación ───────────────────────────────────────────────

// Mapa id_estado → estilos visuales.
// Se extiende si se agregan nuevos estados al catálogo.
const ESTADO_VISUAL: Record<number, { badge: string; dot: string; icon: React.ElementType }> = {
  [ESTADO_DRAFT]: {
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
    dot:   "bg-amber-400",
    icon:  ClockIcon,
  },
  [ESTADO_REVIEW]: {
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    dot:   "bg-blue-500",
    icon:  DocumentMagnifyingGlassIcon,
  },
  [ESTADO_APPROVED]: {
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
    dot:   "bg-emerald-500",
    icon:  CheckBadgeIcon,
  },
  [ESTADO_OBSOLETE]: {
    badge: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
    dot:   "bg-gray-400",
    icon:  ArchiveBoxXMarkIcon,
  },
};

const ESTADO_VISUAL_DEFAULT = {
  badge: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  dot:   "bg-yellow-400",
  icon:  ClockIcon,
};

const getEstadoVisual = (idEstado: number) =>
  ESTADO_VISUAL[idEstado] ?? ESTADO_VISUAL_DEFAULT;

// ─── Formulario compartido (Create / Edit) ────────────────────────────────────

interface SOPFormState {
  code:           string;
  title:          string;
  id_categoria:   number;
  area:           string;
  id_estado:      number;
  content:        string;
  version:        string;
  effective_date: string;
  review_date:    string;
}

const FORM_EMPTY: SOPFormState = {
  code:           "",
  title:          "",
  id_categoria:   0,
  area:           "",
  id_estado:      ESTADO_DRAFT,
  content:        "",
  version:        "1.0",
  effective_date: new Date().toISOString().slice(0, 10),
  review_date:    "",
};

// ─── Modal de creación ────────────────────────────────────────────────────────

interface CreateModalProps {
  isOpen:     boolean;
  isLoading:  boolean;
  catalogos:  CatalogoResponse;
  onClose:    () => void;
  onSubmit:   (data: CreateSOPRequest) => void;
}

const CreateModal: React.FC<CreateModalProps> = ({
  isOpen, isLoading, catalogos, onClose, onSubmit,
}) => {
  const [form, setForm] = useState<SOPFormState>(FORM_EMPTY);
  const firstRef        = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setForm(FORM_EMPTY);
      setTimeout(() => firstRef.current?.focus(), 80);
    }
  }, [isOpen]);

  const set = (field: keyof SOPFormState, value: string | number) =>
    setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = () => {
    const req: CreateSOPRequest = {
      code:           form.code.trim(),
      title:          form.title.trim(),
      id_categoria:   form.id_categoria,
      area:           form.area.trim(),
      content:        form.content.trim(),
      version:        form.version.trim(),
      effective_date: form.effective_date,
      ...(form.review_date ? { review_date: form.review_date } : {}),
    };
    onSubmit(req);
  };

  const isValid =
    form.code.trim() &&
    form.title.trim() &&
    form.id_categoria > 0 &&
    form.area.trim() &&
    form.content.trim() &&
    form.version.trim() &&
    form.effective_date;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit   ={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
            }}
          >
            <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden max-h-[90vh] flex flex-col">

              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <DocumentTextIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">
                      Nuevo SOP
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Se creará en estado Draft
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>

              {/* Cuerpo con scroll */}
              <div className="px-6 pb-6 space-y-4 overflow-y-auto">

                {/* Fila 1: Código + Versión */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Código *">
                    <input
                      ref={firstRef}
                      type="text"
                      value={form.code}
                      onChange={(e) => set("code", e.target.value)}
                      placeholder="SOP-OPE-001"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Versión *">
                    <input
                      type="text"
                      value={form.version}
                      onChange={(e) => set("version", e.target.value)}
                      placeholder="1.0"
                      className={inputClass}
                    />
                  </FormField>
                </div>

                {/* Título */}
                <FormField label="Título *">
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => set("title", e.target.value)}
                    placeholder="Describe brevemente el procedimiento"
                    className={inputClass}
                  />
                </FormField>

                {/* Fila 2: Categoría + Área */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Categoría *">
                    <SelectField
                      value={form.id_categoria}
                      onChange={(v) => set("id_categoria", v)}
                      placeholder="Selecciona una categoría"
                      options={catalogos.categorias.map((c) => ({ value: c.id, label: c.nombre }))}
                    />
                  </FormField>
                  <FormField label="Área *">
                    <input
                      type="text"
                      value={form.area}
                      onChange={(e) => set("area", e.target.value)}
                      placeholder="Ej: Logística, Atención al cliente"
                      className={inputClass}
                    />
                  </FormField>
                </div>

                {/* Fila 3: Fecha efectiva + Fecha revisión */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Fecha efectiva *">
                    <input
                      type="date"
                      value={form.effective_date}
                      onChange={(e) => set("effective_date", e.target.value)}
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Fecha de revisión">
                    <input
                      type="date"
                      value={form.review_date}
                      onChange={(e) => set("review_date", e.target.value)}
                      className={inputClass}
                    />
                  </FormField>
                </div>

                {/* Contenido */}
                <FormField label="Contenido *">
                  <textarea
                    value={form.content}
                    onChange={(e) => set("content", e.target.value)}
                    placeholder="Describe paso a paso el procedimiento operativo..."
                    rows={6}
                    className={`${inputClass} resize-none`}
                  />
                </FormField>

                {/* Aviso */}
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/40">
                  <ExclamationTriangleIcon className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-amber-700 dark:text-amber-300 leading-snug">
                    El SOP se creará en estado <strong>Draft</strong>. Para publicarlo deberás
                    cambiarlo a <strong>Approved</strong> una vez revisado.
                  </p>
                </div>

                {/* Botones */}
                <div className="flex gap-2.5">
                  <button
                    onClick={onClose}
                    disabled={isLoading}
                    className={btnSecondary}
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={isLoading || !isValid}
                    className={btnPrimary}
                  >
                    {isLoading ? (
                      <>
                        <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                        Creando…
                      </>
                    ) : "Crear SOP"}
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

// ─── Modal de edición ─────────────────────────────────────────────────────────

interface EditModalProps {
  sop:       SOP | null;
  isLoading: boolean;
  catalogos: CatalogoResponse;
  onClose:   () => void;
  onSubmit:  (id: number, data: UpdateSOPRequest) => void;
}

const EditModal: React.FC<EditModalProps> = ({
  sop, isLoading, catalogos, onClose, onSubmit,
}) => {
  const [form, setForm] = useState<SOPFormState>(FORM_EMPTY);

  useEffect(() => {
    if (sop) {
      setForm({
        code:           sop.code,
        title:          sop.title,
        id_categoria:   sop.id_categoria,
        area:           sop.area,
        id_estado:      sop.id_estado,
        content:        sop.content,
        version:        sop.version,
        effective_date: sop.effective_date,
        review_date:    sop.review_date ?? "",
      });
    }
  }, [sop]);

  const set = (field: keyof SOPFormState, value: string | number) =>
    setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = () => {
    if (!sop) return;
    const req: UpdateSOPRequest = {
      title:          form.title.trim(),
      id_categoria:   form.id_categoria,
      area:           form.area.trim(),
      id_estado:      form.id_estado,
      content:        form.content.trim(),
      version:        form.version.trim(),
      effective_date: form.effective_date,
      ...(form.review_date ? { review_date: form.review_date } : {}),
    };
    onSubmit(sop.id, req);
  };

  const isValid =
    form.title.trim() &&
    form.id_categoria > 0 &&
    form.area.trim() &&
    form.id_estado > 0 &&
    form.content.trim() &&
    form.version.trim() &&
    form.effective_date;

  return (
    <AnimatePresence>
      {!!sop && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit   ={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
          >
            <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden max-h-[90vh] flex flex-col">

              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                    <PencilSquareIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-white">
                      Editar SOP
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-mono">
                      {sop?.code}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>

              {/* Cuerpo */}
              <div className="px-6 pb-6 space-y-4 overflow-y-auto">

                {/* Título */}
                <FormField label="Título *">
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => set("title", e.target.value)}
                    className={inputClass}
                  />
                </FormField>

                {/* Fila: Categoría + Área */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Categoría *">
                    <SelectField
                      value={form.id_categoria}
                      onChange={(v) => set("id_categoria", v)}
                      placeholder="Selecciona una categoría"
                      options={catalogos.categorias.map((c) => ({ value: c.id, label: c.nombre }))}
                    />
                  </FormField>
                  <FormField label="Área *">
                    <input
                      type="text"
                      value={form.area}
                      onChange={(e) => set("area", e.target.value)}
                      className={inputClass}
                    />
                  </FormField>
                </div>

                {/* Fila: Estado + Versión */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Estado *">
                    <SelectField
                      value={form.id_estado}
                      onChange={(v) => set("id_estado", v)}
                      placeholder="Selecciona un estado"
                      options={catalogos.estados.map((e) => ({ value: e.id, label: e.nombre }))}
                    />
                  </FormField>
                  <FormField label="Versión *">
                    <input
                      type="text"
                      value={form.version}
                      onChange={(e) => set("version", e.target.value)}
                      className={inputClass}
                    />
                  </FormField>
                </div>

                {/* Fila: Fechas */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Fecha efectiva *">
                    <input
                      type="date"
                      value={form.effective_date}
                      onChange={(e) => set("effective_date", e.target.value)}
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Fecha de revisión">
                    <input
                      type="date"
                      value={form.review_date}
                      onChange={(e) => set("review_date", e.target.value)}
                      className={inputClass}
                    />
                  </FormField>
                </div>

                {/* Contenido */}
                <FormField label="Contenido *">
                  <textarea
                    value={form.content}
                    onChange={(e) => set("content", e.target.value)}
                    rows={6}
                    className={`${inputClass} resize-none`}
                  />
                </FormField>

                {/* Botones */}
                <div className="flex gap-2.5">
                  <button onClick={onClose} disabled={isLoading} className={btnSecondary}>
                    Cancelar
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={isLoading || !isValid}
                    className={btnPrimary}
                  >
                    {isLoading ? (
                      <>
                        <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                        Guardando…
                      </>
                    ) : "Guardar cambios"}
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

// ─── Modal de confirmación de eliminación ─────────────────────────────────────

interface DeleteModalProps {
  sop:       SOP | null;
  isLoading: boolean;
  onClose:   () => void;
  onConfirm: (id: number) => void;
}

const DeleteModal: React.FC<DeleteModalProps> = ({
  sop, isLoading, onClose, onConfirm,
}) => (
  <AnimatePresence>
    {!!sop && (
      <>
        <motion.div
          key="overlay"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        />

        <motion.div
          key="modal"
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
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Eliminar SOP
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Esta acción no puede deshacerse
                  </p>
                </div>
              </div>

              <p className="text-sm text-gray-600 dark:text-gray-400">
                ¿Estás seguro de que deseas eliminar el SOP{" "}
                <span className="font-semibold text-gray-900 dark:text-white font-mono">
                  {sop.code}
                </span>
                ?
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                El registro será desactivado y dejará de aparecer en los listados.
              </p>
            </div>

            <div className="px-6 pb-6 flex gap-2.5">
              <button onClick={onClose} disabled={isLoading} className={btnSecondary}>
                Cancelar
              </button>
              <button
                onClick={() => onConfirm(sop.id)}
                disabled={isLoading}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Eliminando…
                  </>
                ) : (
                  <>
                    <TrashIcon className="h-4 w-4" />
                    Eliminar
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>
);

// ─── Modal de vista detalle ───────────────────────────────────────────────────

interface ViewModalProps {
  sop:     SOP | null;
  onClose: () => void;
}

const ViewModal: React.FC<ViewModalProps> = ({ sop, onClose }) => {
  const visual = sop ? getEstadoVisual(sop.id_estado) : ESTADO_VISUAL_DEFAULT;
  const Icon   = visual.icon;

  return (
    <AnimatePresence>
      {!!sop && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit   ={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700/60 overflow-hidden max-h-[90vh] flex flex-col">

              {/* Header */}
              <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
                <div className="flex-1 pr-4">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-xs font-mono font-semibold text-gray-400 dark:text-gray-500">
                      {sop.code}
                    </span>
                    <span className="text-gray-300 dark:text-gray-600">·</span>
                    <span className="text-xs text-gray-400">v{sop.version}</span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${visual.badge}`}>
                      <Icon className="h-3 w-3" />
                      {sop.estado}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
                    {sop.title}
                  </h2>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0"
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>

              {/* Metadata */}
              <div className="px-6 py-3 bg-gray-50/50 dark:bg-gray-800/30 border-b border-gray-100 dark:border-gray-800 shrink-0">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {[
                    { label: "Categoría",       value: sop.categoria },
                    { label: "Área",            value: sop.area },
                    { label: "Fecha efectiva",  value: sop.effective_date },
                    { label: "Fecha revisión",  value: sop.review_date ?? "—" },
                  ].map((m) => (
                    <div key={m.label}>
                      <p className="text-gray-400 dark:text-gray-500 uppercase tracking-wider font-semibold mb-0.5">
                        {m.label}
                      </p>
                      <p className="text-gray-700 dark:text-gray-300 font-medium">{m.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Contenido */}
              <div className="px-6 py-5 overflow-y-auto">
                <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
                  Contenido del procedimiento
                </p>
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <pre className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300 font-sans leading-relaxed">
                    {sop.content}
                  </pre>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 flex items-center justify-between shrink-0">
                <p className="text-xs text-gray-400">
                  Creado: {sop.created_at} · Actualizado: {sop.updated_at}
                </p>
                <button onClick={onClose} className={`${btnSecondary} flex-none w-auto px-4`}>
                  Cerrar
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// ─── Card individual de SOP ───────────────────────────────────────────────────

interface SOPCardProps {
  sop:      SOP;
  isActing: boolean;
  index:    number;
  onView:   (sop: SOP) => void;
  onEdit:   (sop: SOP) => void;
  onDelete: (sop: SOP) => void;
}

const SOPCard: React.FC<SOPCardProps> = ({
  sop, isActing, index, onView, onEdit, onDelete,
}) => {
  const visual = getEstadoVisual(sop.id_estado);
  const Icon   = visual.icon;

  // Preview del contenido: primeras 120 caracteres
  const contentPreview = sop.content.length > 120
    ? sop.content.slice(0, 120).trimEnd() + "…"
    : sop.content;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.25 }}
    >
      <Card className="flex flex-col h-full hover:shadow-md transition-shadow duration-200">

        {/* ── Tope de color por estado ── */}
        <div className={`h-1 w-full rounded-t-2xl ${visual.dot}`} />

        <div className="p-5 flex flex-col flex-1 gap-4">

          {/* ── Encabezado: código + badge + acciones ── */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono font-bold text-gray-400 dark:text-gray-500 tracking-wider">
                  {sop.code}
                </span>
                <span className="text-gray-200 dark:text-gray-700">·</span>
                <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                  v{sop.version}
                </span>
              </div>
              <h3
                className="text-sm font-bold text-gray-900 dark:text-white leading-snug line-clamp-2 cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                onClick={() => onView(sop)}
              >
                {sop.title}
              </h3>
            </div>

            {/* Badge de estado */}
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${visual.badge}`}>
              <Icon className="h-3 w-3" />
              {sop.estado}
            </span>
          </div>

          {/* ── Preview de contenido ── */}
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-3 flex-1">
            {contentPreview}
          </p>

          {/* ── Metadata ── */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <MetaItem label="Categoría" value={sop.categoria} />
            <MetaItem label="Área"      value={sop.area} />
            <MetaItem label="Vigente"   value={sop.effective_date} />
            <MetaItem
              label="Revisión"
              value={sop.review_date ?? "—"}
              muted={!sop.review_date}
            />
          </div>

          {/* ── Divider ── */}
          <div className="border-t border-gray-100 dark:border-gray-800" />

          {/* ── Footer: fecha + acciones ── */}
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-400 dark:text-gray-500 tabular-nums">
              {sop.updated_at}
            </p>

            <div className="flex items-center gap-1">
              <ActionButton
                icon={EyeIcon}
                label="Ver detalle"
                onClick={() => onView(sop)}
                disabled={isActing}
                color="blue"
              />
              <ActionButton
                icon={PencilSquareIcon}
                label="Editar"
                onClick={() => onEdit(sop)}
                disabled={isActing}
                color="indigo"
              />
              <ActionButton
                icon={TrashIcon}
                label="Eliminar"
                onClick={() => onDelete(sop)}
                disabled={isActing}
                color="red"
              />
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
};

// ─── Item de metadata de la card ─────────────────────────────────────────────

interface MetaItemProps {
  label: string;
  value: string;
  muted?: boolean;
}

const MetaItem: React.FC<MetaItemProps> = ({ label, value, muted }) => (
  <div>
    <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-0.5">
      {label}
    </p>
    <p className={`text-xs font-medium truncate ${muted ? "text-gray-300 dark:text-gray-600" : "text-gray-700 dark:text-gray-300"}`}>
      {value}
    </p>
  </div>
);

// ─── Pequeños componentes reutilizables ───────────────────────────────────────

interface ActionButtonProps {
  icon:     React.ElementType;
  label:    string;
  onClick:  () => void;
  disabled: boolean;
  color:    "blue" | "indigo" | "red";
}

const colorMap: Record<string, string> = {
  blue:  "text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30",
  indigo:"text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30",
  red:   "text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30",
};

const ActionButton: React.FC<ActionButtonProps> = ({
  icon: Icon, label, onClick, disabled, color,
}) => (
  <button
    title={label}
    onClick={onClick}
    disabled={disabled}
    className={`p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${colorMap[color]}`}
  >
    <Icon className="h-4 w-4" />
  </button>
);

interface FormFieldProps {
  label:    string;
  children: React.ReactNode;
}

const FormField: React.FC<FormFieldProps> = ({ label, children }) => (
  <div className="space-y-1.5">
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
    </label>
    {children}
  </div>
);

interface SelectFieldProps {
  value:       number;
  onChange:    (value: number) => void;
  placeholder: string;
  options:     { value: number; label: string }[];
}

const SelectField: React.FC<SelectFieldProps> = ({
  value, onChange, placeholder, options,
}) => (
  <div className="relative">
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`${inputClass} appearance-none pr-8 cursor-pointer`}
    >
      <option value={0} disabled>{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
    <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
  </div>
);

// ─── Estilos reutilizables ────────────────────────────────────────────────────

const inputClass =
  "w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 " +
  "bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 " +
  "transition-all placeholder-gray-300 dark:placeholder-gray-600";

const btnSecondary =
  "flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 " +
  "text-sm font-semibold text-gray-600 dark:text-gray-400 " +
  "hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors " +
  "disabled:opacity-50 disabled:cursor-not-allowed";

const btnPrimary =
  "flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 " +
  "text-sm font-semibold text-white shadow-sm shadow-blue-200 " +
  "transition-colors disabled:opacity-50 disabled:cursor-not-allowed " +
  "flex items-center justify-center gap-2";

// ─── Página principal ─────────────────────────────────────────────────────────

const SOPPage: React.FC = () => {
  const [sops,       setSops]       = useState<SOP[]>([]);
  const [catalogos,  setCatalogos]  = useState<CatalogoResponse>({ categorias: [], estados: [] });
  const [isLoading,  setIsLoading]  = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing,  setIsEditing]  = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actingId,   setActingId]   = useState<number | null>(null);

  const [showCreate,  setShowCreate]  = useState(false);
  const [editingSOP,  setEditingSOP]  = useState<SOP | null>(null);
  const [deletingSOP, setDeletingSOP] = useState<SOP | null>(null);
  const [viewingSOP,  setViewingSOP]  = useState<SOP | null>(null);

  const [filters, setFilters] = useState<SOPFilters>({
    id_categoria: 0,
    id_estado:    0,
    area:         "",
    search:       "",
  });

  const { toast, showToast, hideToast } = useToast();

  // ── Carga inicial de catálogos ─────────────────────────────────────────────
  useEffect(() => {
    GetCatalogosSOPApi()
      .then(setCatalogos)
      .catch(() => showToast("error", "Error", "No se pudieron cargar los catálogos."));
  }, []);

  // ── Carga del listado ──────────────────────────────────────────────────────
  const fetchSOPs = useCallback(async (f?: Partial<SOPFilters>) => {
    try {
      setIsLoading(true);
      const data = await GetSOPsApi(f ?? filters);
      setSops(data);
    } catch {
      showToast("error", "Error", "No se pudieron cargar los SOPs.");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchSOPs(); }, [fetchSOPs]);

  // ── Aplicar filtros ────────────────────────────────────────────────────────
  const handleFilterChange = (partial: Partial<SOPFilters>) => {
    const next = { ...filters, ...partial };
    setFilters(next);
    fetchSOPs(next);
  };

  // ── Crear ──────────────────────────────────────────────────────────────────
  const handleCreate = async (data: CreateSOPRequest) => {
    try {
      setIsCreating(true);
      await CreateSOPApi(data);
      setShowCreate(false);
      showToast("success", "¡Creado!", `SOP ${data.code} registrado exitosamente.`);
      await fetchSOPs();
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo crear el SOP.");
    } finally {
      setIsCreating(false);
    }
  };

  // ── Actualizar ─────────────────────────────────────────────────────────────
  const handleUpdate = async (id: number, data: UpdateSOPRequest) => {
    try {
      setIsEditing(true);
      setActingId(id);
      await UpdateSOPApi(id, data);
      setEditingSOP(null);
      showToast("success", "¡Actualizado!", "Los cambios fueron guardados exitosamente.");
      await fetchSOPs();
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo actualizar el SOP.");
    } finally {
      setIsEditing(false);
      setActingId(null);
    }
  };

  // ── Eliminar ───────────────────────────────────────────────────────────────
  const handleDelete = async (id: number) => {
    try {
      setIsDeleting(true);
      setActingId(id);
      await DeleteSOPApi(id);
      setDeletingSOP(null);
      showToast("success", "Eliminado", "El SOP fue eliminado correctamente.");
      await fetchSOPs();
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.message ?? "No se pudo eliminar el SOP.");
    } finally {
      setIsDeleting(false);
      setActingId(null);
    }
  };

  // ── Stats ──────────────────────────────────────────────────────────────────
  const totalApproved = sops.filter((s) => s.id_estado === ESTADO_APPROVED).length;
  const totalDraft    = sops.filter((s) => s.id_estado === ESTADO_DRAFT).length;
  const totalReview   = sops.filter((s) => s.id_estado === ESTADO_REVIEW).length;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={5000}
      />

      <CreateModal
        isOpen={showCreate}
        isLoading={isCreating}
        catalogos={catalogos}
        onClose={() => setShowCreate(false)}
        onSubmit={handleCreate}
      />

      <EditModal
        sop={editingSOP}
        isLoading={isEditing}
        catalogos={catalogos}
        onClose={() => setEditingSOP(null)}
        onSubmit={handleUpdate}
      />

      <DeleteModal
        sop={deletingSOP}
        isLoading={isDeleting}
        onClose={() => setDeletingSOP(null)}
        onConfirm={handleDelete}
      />

      <ViewModal
        sop={viewingSOP}
        onClose={() => setViewingSOP(null)}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        {/* Header */}
        <PageHeader
          title="Procedimientos Operativos"
          subtitle="Centraliza y gestiona los SOPs de la organización"
          actions={[{
            label:   "Nuevo SOP",
            icon:    PlusIcon,
            onClick: () => setShowCreate(true),
            variant: "primary",
          }]}
        />

        {/* Cards de resumen */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[
            {
              label: "Total SOPs",
              value: String(sops.length),
              color: "text-gray-900 dark:text-white",
              sub:   null,
            },
            {
              label: "Aprobados",
              value: String(totalApproved),
              color: "text-emerald-600 dark:text-emerald-400",
              sub:   null,
            },
            {
              label: "En revisión",
              value: String(totalReview),
              color: "text-blue-600 dark:text-blue-400",
              sub:   null,
            },
            {
              label: "Borradores",
              value: String(totalDraft),
              color: "text-amber-600 dark:text-amber-400",
              sub:   totalDraft > 0 ? "Pendientes de revisión" : null,
            },
          ].map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="px-5 py-4">
                <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                  {card.label}
                </p>
                <p className={`text-3xl font-bold mt-1 tabular-nums ${card.color}`}>
                  {card.value}
                </p>
                {card.sub && (
                  <p className="text-xs text-amber-500 mt-1">{card.sub}</p>
                )}
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Barra de filtros */}
        <Card className="overflow-hidden">
          <div className="px-6 py-4">
            <div className="flex flex-col sm:flex-row gap-3">

              {/* Búsqueda */}
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange({ search: e.target.value })}
                  placeholder="Buscar por código o título…"
                  className={`${inputClass} pl-9`}
                />
              </div>

              {/* Filtro categoría */}
              <div className="relative min-w-[160px]">
                <FunnelIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                <select
                  value={filters.id_categoria}
                  onChange={(e) => handleFilterChange({ id_categoria: Number(e.target.value) })}
                  className={`${inputClass} pl-9 appearance-none pr-8 cursor-pointer`}
                >
                  <option value={0}>Todas las categorías</option>
                  {catalogos.categorias.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              </div>

              {/* Filtro estado */}
              <div className="relative min-w-[140px]">
                <select
                  value={filters.id_estado}
                  onChange={(e) => handleFilterChange({ id_estado: Number(e.target.value) })}
                  className={`${inputClass} appearance-none pr-8 cursor-pointer`}
                >
                  <option value={0}>Todos los estados</option>
                  {catalogos.estados.map((e) => (
                    <option key={e.id} value={e.id}>{e.nombre}</option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              </div>
            </div>
          </div>
        </Card>

        {/* Grid de cards */}

        {/* Carga */}
        {isLoading && (
          <div className="flex flex-col items-center gap-3 py-20">
            <div className="w-8 h-8 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
            <p className="text-sm text-gray-400">Cargando procedimientos…</p>
          </div>
        )}

        {/* Vacío */}
        {!isLoading && sops.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-20">
            <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
              <DocumentTextIcon className="h-7 w-7 text-gray-400" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                No hay procedimientos registrados
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Crea el primer SOP para comenzar a documentar los procesos.
              </p>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            >
              <PlusIcon className="h-4 w-4" />
              Nuevo SOP
            </button>
          </div>
        )}

        {/* Cards */}
        {!isLoading && sops.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {sops.map((sop, i) => (
                <SOPCard
                  key={sop.id}
                  sop={sop}
                  index={i}
                  isActing={actingId === sop.id}
                  onView={(s)   => setViewingSOP(s)}
                  onEdit={(s)   => setEditingSOP(s)}
                  onDelete={(s) => setDeletingSOP(s)}
                />
              ))}
            </div>

            {/* Contador */}
            <p className="text-xs text-gray-400 dark:text-gray-500 text-right">
              {sops.length} procedimiento{sops.length !== 1 ? "s" : ""}
            </p>
          </>
        )}
      </motion.div>
    </>
  );
};

export default SOPPage;