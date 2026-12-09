import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowUpTrayIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  DocumentArrowDownIcon,
  CloudArrowUpIcon,
} from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
// @ts-ignore — requiere "**/*.xlsx" en assetsInclude de vite.config.ts
import planoArticulosAsset from "./planoArticulos.xlsx";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import Card from "../../../../shared/components/ui/Card";
import {
  ArticulosRecentsApi,
  GruposArticuloApi,
  PresentacionesApi,
  RegisterArticuloApi,
  UnidadesMedidaApi,
  UpdateArticuloApi,
} from "../api";
import { ArticuloRequest } from "../type";

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface RefItem { id: number; nombre: string; }
type RowStatus = "nuevo" | "actualizar" | "error";

interface PreviewRow {
  _rowNum:             number;
  status:              RowStatus;
  errors:              string[];
  existingId?:         number;
  codigo:              string;
  nombre:              string;
  descripcion:         string;
  grupo_nombre:        string;
  id_tipo_articulo:    number | null;
  unidad_nombre:       string;
  id_unidad_medida:    number | null;
  factor_unidad_base:  number;
  presentacion_nombre: string;
  id_presentacion:     number | null;
  is_active:           boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const normalize = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

const STATUS_CFG = {
  nuevo:     { label: "Nuevo",      badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300", row: "hover:bg-emerald-50/60 dark:hover:bg-emerald-900/10" },
  actualizar:{ label: "Actualizar", badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",             row: "hover:bg-blue-50/60 dark:hover:bg-blue-900/10"       },
  error:     { label: "Error",      badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",                 row: "bg-red-50/40 dark:bg-red-900/10"                    },
};

// ─── Componente ───────────────────────────────────────────────────────────────

const ImportArticulosPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [grupos,          setGrupos]          = useState<RefItem[]>([]);
  const [unidades,        setUnidades]        = useState<RefItem[]>([]);
  const [presentaciones,  setPresentaciones]  = useState<RefItem[]>([]);
  const [existingCodigos, setExistingCodigos] = useState<Map<string, number>>(new Map());

  const [fileName,     setFileName]     = useState<string>("");
  const [preview,      setPreview]      = useState<PreviewRow[]>([]);
  const [step,         setStep]         = useState<"upload" | "preview" | "done">("upload");
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ creados: number; actualizados: number; errores: number } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [gRes, uRes, pRes, aRes] = await Promise.all([
          GruposArticuloApi(), UnidadesMedidaApi(), PresentacionesApi(), ArticulosRecentsApi(),
        ]);
        if (Array.isArray(gRes?.data))  setGrupos(gRes.data);
        if (Array.isArray(uRes?.data))  setUnidades(uRes.data);
        if (Array.isArray(pRes?.data))  setPresentaciones(pRes.data);
        if (Array.isArray(aRes?.data)) {
          const map = new Map<string, number>();
          aRes.data.forEach((a: any) => map.set(normalize(a.codigo), a.id));
          setExistingCodigos(map);
        }
      } catch { /* silencioso */ }
    })();
  }, []);

  // ── Descargar plantilla — asset importado desde la misma carpeta ──────────────
  const handleDownload = () => {
    const a    = document.createElement("a");
    a.href     = planoArticulosAsset as string;
    a.download = "planoArticulos.xlsx";
    a.click();
  };

  // ── Procesar archivo ──────────────────────────────────────────────────────────
  const processFile = useCallback(
    (file: File) => {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const wb   = XLSX.read(new Uint8Array(evt.target?.result as ArrayBuffer), { type: "array" });
          const ws   = wb.Sheets[wb.SheetNames[0]];
          const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
          if (rows.length < 2) { showToast("error", "Sin datos", "El archivo está vacío."); return; }

          const headers  = (rows[0] as string[]).map((h) => normalize(h));
          const dataRows = rows.slice(1).filter((r) => r.some((c: any) => String(c).trim() !== ""));

          const parsed: PreviewRow[] = dataRows.map((row, idx) => {
            const get = (col: string) => {
              const i = headers.indexOf(normalize(col));
              return i >= 0 ? String(row[i] ?? "").trim() : "";
            };

            const codigo      = get("CODIGO")       || get("codigo");
            const nombre      = get("NOMBRE")       || get("nombre");
            const descripcion = get("DESCRIPCION")  || get("descripcion");
            const grupoVal    = get("ID_TIPO_ARTICULO")  || get("grupo_articulo");
            const unidadVal   = get("ID_UNIDAD_MEDIA")   || get("unidad_medida");
            const presVal     = get("ID_PRESETACION")    || get("presentacion");
            const factorVal   = get("FACTOR_BASE")       || get("factor_unidad_base");
            const estadoVal   = get("ESTADO")            || get("is_active");

            const errors: string[] = [];
            if (!codigo)                      errors.push("Código obligatorio.");
            if (!nombre || nombre.length < 3) errors.push("Nombre mínimo 3 caracteres.");

            const grupoMatch  = grupos.find((g) => normalize(g.nombre) === normalize(grupoVal));
            if (!grupoVal)        errors.push("Grupo / tipo obligatorio.");
            else if (!grupoMatch) errors.push(`Grupo "${grupoVal}" no reconocido.`);

            const unidadMatch = unidades.find((u) => normalize(u.nombre) === normalize(unidadVal));
            if (!unidadVal)        errors.push("Unidad de medida obligatoria.");
            else if (!unidadMatch) errors.push(`Unidad "${unidadVal}" no reconocida.`);

            const presMatch = presVal
              ? presentaciones.find((p) => normalize(p.nombre) === normalize(presVal))
              : undefined;
            if (presVal && !presMatch) errors.push(`Presentación "${presVal}" no reconocida.`);

            const factor   = parseFloat(factorVal) || 1;
            const eNorm    = normalize(estadoVal);
            const isActive = eNorm === "activo" || eNorm === "true" || eNorm === "1";
            const existing = existingCodigos.get(normalize(codigo));
            const status: RowStatus = errors.length > 0 ? "error" : existing ? "actualizar" : "nuevo";

            return {
              _rowNum: idx + 2, status, errors, existingId: existing,
              codigo, nombre, descripcion,
              grupo_nombre: grupoVal,     id_tipo_articulo: grupoMatch?.id ?? null,
              unidad_nombre: unidadVal,   id_unidad_medida: unidadMatch?.id ?? null,
              factor_unidad_base: factor,
              presentacion_nombre: presVal, id_presentacion: presMatch?.id ?? null,
              is_active: isActive,
            };
          });

          setPreview(parsed);
          setStep("preview");
        } catch {
          showToast("error", "Archivo inválido", "Verifica que sea un .xlsx válido.");
        }
      };
      reader.readAsArrayBuffer(file);
    },
    [grupos, unidades, presentaciones, existingCodigos]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  // ── Confirmar carga ───────────────────────────────────────────────────────────
  const handleConfirm = async () => {
    const valid = preview.filter((r) => r.status !== "error");
    if (!valid.length) { showToast("error", "Sin filas válidas", "Corrige los errores primero."); return; }

    setIsProcessing(true);
    let creados = 0, actualizados = 0, errores = 0;
    for (const row of valid) {
      const payload: ArticuloRequest = {
        codigo: row.codigo, nombre: row.nombre, descripcion: row.descripcion,
        id_tipo_articulo: row.id_tipo_articulo!, id_unidad_medida: row.id_unidad_medida!,
        factor_unidad_base: row.factor_unidad_base,
        id_presentacion: row.id_presentacion ?? undefined, is_active: row.is_active,
      };
      try {
        if (row.status === "actualizar" && row.existingId) { await UpdateArticuloApi(row.existingId, payload); actualizados++; }
        else { await RegisterArticuloApi(payload); creados++; }
      } catch { errores++; }
    }
    setUploadResult({ creados, actualizados, errores });
    setIsProcessing(false);
    setStep("done");
  };

  const reset = () => { setStep("upload"); setPreview([]); setFileName(""); setUploadResult(null); };
  const counts = preview.reduce((acc, r) => { acc[r.status]++; return acc; }, { nuevo: 0, actualizar: 0, error: 0 });

  // ─── RENDER ───────────────────────────────────────────────────────────────────
  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
             message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }} className="space-y-6">

        {/* Header manual para control total del botón Volver */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
              Carga masiva de artículos
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2 text-base">
              Importa o actualiza artículos desde un archivo Excel
            </p>
          </div>
          <button
            onClick={() => navigate("/inventario/search-articulos")}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl
              bg-red-500 hover:bg-red-600 active:scale-[0.98]
              text-white text-sm font-semibold transition-all duration-150 flex-shrink-0"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Volver
          </button>
        </div>

        {/* ══════════════ PASO 1 — Upload ══════════════ */}
        <AnimatePresence mode="wait">
          {step === "upload" && (
            <motion.div key="upload"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                {/* ── Panel 1: Descargar ── */}
                <Card className="overflow-hidden p-7 flex flex-col gap-5 transition-shadow duration-200 shadow-md shadow-gray-200/80 hover:shadow-xl hover:shadow-blue-200/60 hover:-translate-y-1 dark:shadow-none dark:hover:shadow-blue-900/20">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                      <DocumentArrowDownIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-blue-600 dark:text-blue-400">Paso 01</p>
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white leading-tight mt-0.5">
                        Descarga la plantilla
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                    Descarga el archivo Excel oficial con los encabezados requeridos y listas desplegables
                    preconfiguradas para grupo, unidad de medida, presentación y estado.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {["CODIGO", "NOMBRE", "ID_TIPO_ARTICULO", "ID_UNIDAD_MEDIA", "ID_PRESETACION", "ESTADO"].map((col) => (
                      <span key={col}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800
                          text-[11px] font-mono font-medium text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
                        {col}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={handleDownload}
                    className="mt-auto flex items-center justify-center gap-2 w-full py-3 rounded-xl
                      bg-blue-600 hover:bg-blue-700 active:scale-[0.98]
                      text-white text-sm font-semibold tracking-wide transition-all duration-150"
                  >
                    <DocumentArrowDownIcon className="h-4 w-4" />
                    Descargar plantilla .xlsx
                  </button>
                </Card>

                {/* ── Panel 2: Subir ── */}
                <Card className="overflow-hidden p-7 flex flex-col gap-5 transition-shadow duration-200 shadow-md shadow-gray-200/80 hover:shadow-xl hover:shadow-emerald-200/60 hover:-translate-y-1 dark:shadow-none dark:hover:shadow-emerald-900/20">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                      <CloudArrowUpIcon className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-emerald-600 dark:text-emerald-400">Paso 02</p>
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white leading-tight mt-0.5">
                        Sube el archivo completado
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                    Una vez completado el archivo, cárgalo aquí. Podrás revisar cada fila antes de confirmar.
                    Los códigos existentes serán <strong className="text-gray-700 dark:text-gray-300">actualizados</strong>;
                    los nuevos serán <strong className="text-gray-700 dark:text-gray-300">creados</strong>.
                  </p>

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`flex-1 min-h-[140px] rounded-xl border-2 border-dashed cursor-pointer
                      flex flex-col items-center justify-center gap-3 transition-all duration-200
                      ${isDragging
                        ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20"
                        : "border-gray-200 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-800/40 hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10"
                      }`}
                  >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                      isDragging ? "bg-emerald-100 dark:bg-emerald-900/40 scale-110" : "bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700"
                    }`}>
                      <CloudArrowUpIcon className={`h-5 w-5 transition-colors ${isDragging ? "text-emerald-500" : "text-gray-400"}`} />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {isDragging ? "Suelta el archivo" : "Arrastra tu archivo aquí"}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                        o haz clic para explorar &mdash; <span className="font-mono">.xlsx</span>
                      </p>
                    </div>
                  </div>
                  <input ref={fileInputRef} type="file" accept=".xlsx,.xls"
                         onChange={handleFileChange} className="hidden" />
                </Card>
              </div>
            </motion.div>
          )}

          {/* ══════════════ PASO 2 — Preview ══════════════ */}
          {step === "preview" && (
            <motion.div key="preview"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }} className="space-y-4"
            >
              {/* Barra de acciones */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Nombre del archivo */}
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                  <DocumentArrowDownIcon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <span className="text-xs font-mono text-gray-600 dark:text-gray-300 max-w-[200px] truncate">{fileName}</span>
                </div>

                {/* Contadores */}
                <div className="flex items-center gap-2">
                  {counts.nuevo > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> {counts.nuevo} nuevos
                    </span>
                  )}
                  {counts.actualizar > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> {counts.actualizar} a actualizar
                    </span>
                  )}
                  {counts.error > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border border-red-200 dark:border-red-800/50">
                      <ExclamationCircleIcon className="h-3.5 w-3.5" /> {counts.error} con errores
                    </span>
                  )}
                </div>

                <div className="flex-1" />

                {/* Botones */}
                <button onClick={reset}
                  className="px-4 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-600
                    text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors">
                  Cambiar archivo
                </button>
                <button onClick={handleConfirm}
                  disabled={isProcessing || counts.nuevo + counts.actualizar === 0}
                  className="px-5 py-2 text-sm rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50
                    disabled:cursor-not-allowed text-white font-semibold transition-all flex items-center gap-2">
                  {isProcessing ? (
                    <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg> Procesando…</>
                  ) : (
                    <><ArrowUpTrayIcon className="h-4 w-4" /> Confirmar carga</>
                  )}
                </button>
              </div>

              {/* Tabla */}
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-700">
                        {[
                          { label: "#",         cls: "w-10"  },
                          { label: "Estado",    cls: "w-28"  },
                          { label: "Código",    cls: "w-32"  },
                          { label: "Nombre",    cls: ""      },
                          { label: "Grupo",     cls: "w-36"  },
                          { label: "Unidad",    cls: "w-28"  },
                          { label: "Factor",    cls: "w-20"  },
                          { label: "Presentación", cls: "w-28" },
                          { label: "Activo",    cls: "w-20"  },
                          { label: "Errores",   cls: "w-52"  },
                        ].map(({ label, cls }) => (
                          <th key={label} className={`text-left px-3 py-3 font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap ${cls}`}>
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {preview.map((row) => {
                        const cfg = STATUS_CFG[row.status];
                        return (
                          <tr key={row._rowNum} className={`transition-colors ${cfg.row}`}>
                            <td className="px-3 py-2.5 text-gray-400 dark:text-gray-600 font-mono tabular-nums">{row._rowNum}</td>

                            <td className="px-3 py-2.5">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] ${cfg.badge}`}>
                                {row.status === "nuevo"      && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                                {row.status === "actualizar" && <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />}
                                {row.status === "error"      && <ExclamationCircleIcon className="h-3 w-3" />}
                                {cfg.label}
                              </span>
                            </td>

                            <td className="px-3 py-2.5">
                              <code className="text-[11px] bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded-lg border border-gray-200 dark:border-gray-700">
                                {row.codigo || "—"}
                              </code>
                            </td>

                            <td className="px-3 py-2.5 max-w-[200px]">
                              <p className="font-medium text-gray-800 dark:text-gray-200 truncate" title={row.nombre}>
                                {row.nombre || <span className="text-gray-300 dark:text-gray-600 font-normal italic">vacío</span>}
                              </p>
                            </td>

                            <td className="px-3 py-2.5">
                              {row.grupo_nombre
                                ? <span className="px-2 py-0.5 rounded-lg bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 text-[11px] font-medium">{row.grupo_nombre}</span>
                                : <span className="text-gray-300 dark:text-gray-600">—</span>}
                            </td>

                            <td className="px-3 py-2.5">
                              {row.unidad_nombre
                                ? <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-[11px] font-medium">{row.unidad_nombre}</span>
                                : <span className="text-gray-300 dark:text-gray-600">—</span>}
                            </td>

                            <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 tabular-nums">{row.factor_unidad_base}</td>

                            <td className="px-3 py-2.5">
                              {row.presentacion_nombre
                                ? <span className="px-2 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 text-[11px] font-medium">{row.presentacion_nombre}</span>
                                : <span className="text-gray-300 dark:text-gray-600">—</span>}
                            </td>

                            <td className="px-3 py-2.5">
                              <span className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                                row.is_active
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                                  : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                              }`}>{row.is_active ? "Activo" : "Inactivo"}</span>
                            </td>

                            <td className="px-3 py-2.5">
                              {row.errors.length > 0
                                ? <ul className="space-y-1">{row.errors.map((e, i) => (
                                    <li key={i} className="flex items-start gap-1 text-red-600 dark:text-red-400">
                                      <ExclamationCircleIcon className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                      <span className="leading-snug">{e}</span>
                                    </li>
                                  ))}</ul>
                                : <span className="text-gray-300 dark:text-gray-700">—</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Footer tabla */}
                <div className="px-4 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 flex items-center justify-between">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {counts.error > 0 && (
                      <span className="text-amber-600 dark:text-amber-400 font-medium mr-1">
                        {counts.error} {counts.error === 1 ? "fila" : "filas"} serán omitidas.
                      </span>
                    )}
                    Total a procesar: <strong className="text-gray-700 dark:text-gray-200">{counts.nuevo + counts.actualizar}</strong> artículos.
                  </p>
                </div>
              </Card>
            </motion.div>
          )}

          {/* ══════════════ RESULTADO ══════════════ */}
          {step === "done" && uploadResult && (
            <motion.div key="done"
              initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="overflow-hidden">
                <div className="h-1 w-full bg-gradient-to-r from-emerald-400 to-blue-500" />
                <div className="py-16 px-8 flex flex-col items-center gap-6 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                    <CheckCircleIcon className="h-9 w-9 text-emerald-600 dark:text-emerald-400" />
                  </div>

                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Carga completada</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5">
                      La importación masiva se procesó correctamente.
                    </p>
                  </div>

                  {/* Métricas */}
                  <div className="grid grid-cols-3 gap-4 w-full max-w-sm mt-2">
                    {[
                      { label: "Creados",      value: uploadResult.creados,      color: "emerald" },
                      { label: "Actualizados", value: uploadResult.actualizados, color: "blue"    },
                      { label: "Errores",      value: uploadResult.errores,      color: "red"     },
                    ].map(({ label, value, color }) => (
                      <div key={label}
                        className={`flex flex-col items-center py-5 px-3 rounded-2xl border
                          bg-${color}-50 dark:bg-${color}-900/20
                          border-${color}-100 dark:border-${color}-800/40`}>
                        <span className={`text-4xl font-bold tabular-nums text-${color}-600 dark:text-${color}-400`}>
                          {value}
                        </span>
                        <span className={`text-xs font-medium mt-1.5 text-${color}-600 dark:text-${color}-400`}>
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-3 mt-2">
                    <button onClick={reset}
                      className="px-5 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-600
                        text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors">
                      Nueva carga
                    </button>
                    <button onClick={() => navigate("/inventario/search-articulos")}
                      className="px-6 py-2.5 text-sm rounded-xl bg-blue-600 hover:bg-blue-700
                        text-white font-semibold transition-colors">
                      Ver catálogo
                    </button>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

      </motion.div>
    </>
  );
};

export default ImportArticulosPage;