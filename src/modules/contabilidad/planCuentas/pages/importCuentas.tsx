import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowUpTrayIcon,
  CheckCircleIcon,
  DocumentArrowDownIcon,
  CloudArrowUpIcon,
  ExclamationCircleIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
// @ts-ignore
import plantillaPUCAsset from "./plantillaPUC.xlsx";

import Toast, { useToast } from "../../../../shared/components/common/toast";
import PageHeader from "../../../../shared/components/common/pageHeader";
import Card from "../../../../shared/components/ui/Card";
import { CuentasRecentesApi, ImportCuentasApi } from "../api";
import {
  CuentaPreviewRow,
  CuentaPreviewStatus,
  ImportCuentasResponse,
  PlanoCuentaRow,
} from "../type";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const normalize = (s: any) => String(s ?? "").trim().toLowerCase();

const parseBool = (s: any): boolean => normalize(s) === "si";

const STATUS_CFG: Record<CuentaPreviewStatus, { label: string; badge: string; row: string }> = {
  nueva:      { label: "Nueva",      badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300", row: "" },
  actualizar: { label: "Actualizar", badge: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",                 row: "bg-sky-50/30 dark:bg-sky-900/10" },
  error:      { label: "Error",      badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",                 row: "bg-red-50/50 dark:bg-red-900/10" },
};

// Valores válidos según los dropdowns del Excel
const NATURALEZAS_VALIDAS = ["activo", "pasivo", "patrimonio", "ingreso", "gasto", "costo"];
const TIPOS_VALIDOS        = ["inventario", "caja", "bancos", "cuentas por cobrar", "cuentas por pagar", "costo venta"];
const NIVELES_VALIDOS      = ["1", "2", "3", "4", "nivel 1", "nivel 2", "nivel 3", "nivel 4"];
const BOOL_VALIDOS         = ["si", "no"];
const ESTADO_VALIDOS       = ["activo", "inactivo"];

// ─── Componente ───────────────────────────────────────────────────────────────

const ImportCuentasPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Códigos existentes en el sistema para saber si crear o actualizar
  const [existingCodigos, setExistingCodigos] = useState<Map<string, number>>(new Map());

  const [fileName,     setFileName]     = useState("");
  const [preview,      setPreview]      = useState<CuentaPreviewRow[]>([]);
  const [step,         setStep]         = useState<"upload" | "preview" | "done">("upload");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result,       setResult]       = useState<ImportCuentasResponse | null>(null);

  // Cargar códigos existentes al montar
  useEffect(() => {
    CuentasRecentesApi()
      .then((res) => {
        if (Array.isArray(res?.data)) {
          const map = new Map<string, number>();
          res.data.forEach((c: any) => map.set(normalize(c.codigo_cuenta), c.id));
          setExistingCodigos(map);
        }
      })
      .catch(() => {});
  }, []);

  // ── Descargar plantilla — asset importado desde la misma carpeta ────────────
  // Vite resuelve el import a una URL con hash y sirve el binario tal cual.
  // Requiere: assetsInclude: ['**/*.xlsx'] en vite.config.ts
  const handleDownload = () => {
    const a    = document.createElement("a");
    a.href     = plantillaPUCAsset as string;
    a.download = "plantillaPUC.xlsx";
    a.click();
  };

  // ── Procesar archivo ──────────────────────────────────────────────────────
  const processFile = useCallback(
    (file: File) => {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const wb   = XLSX.read(new Uint8Array(evt.target?.result as ArrayBuffer), { type: "array" });
          const ws   = wb.Sheets[wb.SheetNames[0]];
          const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });

          if (rows.length < 2) {
            showToast("error", "Archivo vacío", "El archivo no contiene datos.");
            return;
          }

          // Normalizar encabezados
          const headers = (rows[0] as string[]).map((h) => String(h).trim());
          const dataRows = rows.slice(1).filter((r) =>
            r.some((c: any) => String(c).trim() !== "")
          );

          // Mapa de encabezado → índice
          const idx = (col: string) => headers.indexOf(col);

          const parsed: CuentaPreviewRow[] = dataRows.map((row, i) => {
            const get = (col: string) => String(row[idx(col)] ?? "").trim();

            const codigo        = get("CODIGO_CUENTA");
            const nombre        = get("NOMBRE");
            const cuentaPadre   = get("CUENTA_PADRE");
            const naturaleza    = get("ID_NATURALEZA");
            const tipoCuenta    = get("ID_TIPO_CUENTA");
            const nivelRaw      = get("NIVEL_CUENTA");
            const permMov       = get("PERMITE MOVIMIENTOS");
            const reqTerc       = get("REQUIERE_TERCEROS");
            const reqCC         = get("REQUIERE_CENTROS_COSTO");
            const estado        = get("ESTADO");

            const errors: string[] = [];

            if (!codigo)                    errors.push("CODIGO_CUENTA obligatorio.");
            if (!nombre || nombre.length < 3) errors.push("NOMBRE mínimo 3 caracteres.");
            if (!naturaleza)                errors.push("ID_NATURALEZA obligatorio.");
            else if (!NATURALEZAS_VALIDAS.includes(normalize(naturaleza)))
              errors.push(`Naturaleza "${naturaleza}" no reconocida.`);
            if (!nivelRaw)                  errors.push("NIVEL_CUENTA obligatorio.");
            else if (!NIVELES_VALIDOS.includes(normalize(nivelRaw)))
              errors.push(`Nivel "${nivelRaw}" no válido (use 1-4).`);
            if (tipoCuenta && !TIPOS_VALIDOS.includes(normalize(tipoCuenta)))
              errors.push(`Tipo de cuenta "${tipoCuenta}" no reconocido.`);
            if (!BOOL_VALIDOS.includes(normalize(permMov)))
              errors.push(`PERMITE MOVIMIENTOS "${permMov}" inválido (Si/No).`);
            if (!BOOL_VALIDOS.includes(normalize(reqTerc)))
              errors.push(`REQUIERE_TERCEROS "${reqTerc}" inválido (Si/No).`);
            if (!BOOL_VALIDOS.includes(normalize(reqCC)))
              errors.push(`REQUIERE_CENTROS_COSTO "${reqCC}" inválido (Si/No).`);
            if (!ESTADO_VALIDOS.includes(normalize(estado)))
              errors.push(`ESTADO "${estado}" inválido (Activo/Inactivo).`);

            const existingId = existingCodigos.get(normalize(codigo));
            const status: CuentaPreviewStatus =
              errors.length > 0 ? "error" : existingId ? "actualizar" : "nueva";

            return {
              _rowNum:               i + 2,
              status,
              errors,
              existingId,
              codigo_cuenta:         codigo,
              nombre,
              cuenta_padre:          cuentaPadre,
              naturaleza,
              tipo_cuenta:           tipoCuenta,
              nivel_cuenta:          nivelRaw,
              permite_movimientos:   parseBool(permMov),
              requiere_tercero:      parseBool(reqTerc),
              requiere_centro_costo: parseBool(reqCC),
              is_active:             normalize(estado) !== "inactivo",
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
    [existingCodigos]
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

  // ── Confirmar carga ───────────────────────────────────────────────────────
  const handleConfirm = async () => {
    const valid = preview.filter((r) => r.status !== "error");
    if (!valid.length) {
      showToast("error", "Sin filas válidas", "Corrige los errores antes de continuar.");
      return;
    }

    setIsProcessing(true);
    try {
      const filas: PlanoCuentaRow[] = valid.map((row) => ({
        CODIGO_CUENTA:            row.codigo_cuenta,
        NOMBRE:                   row.nombre,
        CUENTA_PADRE:             row.cuenta_padre,
        ID_NATURALEZA:            row.naturaleza,
        ID_TIPO_CUENTA:           row.tipo_cuenta,
        NIVEL_CUENTA:             row.nivel_cuenta,
        "PERMITE MOVIMIENTOS":    row.permite_movimientos ? "Si" : "No",
        REQUIERE_TERCEROS:        row.requiere_tercero ? "Si" : "No",
        REQUIERE_CENTROS_COSTO:   row.requiere_centro_costo ? "Si" : "No",
        ESTADO:                   row.is_active ? "Activo" : "Inactivo",
      }));

      const res = await ImportCuentasApi(filas);
      setResult(res);
      setStep("done");
    } catch (err: any) {
      showToast("error", "Error", err?.response?.data?.error || "Error al procesar la carga.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => { setStep("upload"); setPreview([]); setFileName(""); setResult(null); };

  const counts = preview.reduce(
    (acc, r) => { acc[r.status]++; return acc; },
    { nueva: 0, actualizar: 0, error: 0 }
  );

  // ─── RENDER ───────────────────────────────────────────────────────────────

  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
             message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }} className="space-y-6">

        <PageHeader
          title="Carga masiva del PUC"
          subtitle="Importa o actualiza cuentas contables desde la plantilla Excel"
          action={{
            label: "Volver",
            icon: ArrowLeftIcon,
            onClick: () => navigate("/contabilidad/search-cuentas"),
            variant: "danger",
          }}
        />

        <AnimatePresence mode="wait">

          {/* ══ PASO 1: Upload ══ */}
          {step === "upload" && (
            <motion.div key="upload" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                {/* Panel 1 — Descargar */}
                <Card className="overflow-hidden shadow-md shadow-gray-200/80 dark:shadow-none
                  hover:shadow-xl hover:shadow-blue-200/60 hover:-translate-y-1 transition-all duration-200">
                  <div className="h-1 w-full bg-blue-600" />
                  <div className="p-7 flex flex-col gap-5">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                        <DocumentArrowDownIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-blue-600 dark:text-blue-400">Paso 01</p>
                        <h3 className="text-base font-semibold text-gray-900 dark:text-white mt-0.5">
                          Descarga la plantilla PUC
                        </h3>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                      El archivo contiene los encabezados correctos y listas desplegables para
                      naturaleza, tipo de cuenta, booleanos y estado.
                    </p>
                    {/* Columnas */}
                    <div className="flex flex-wrap gap-2">
                      {["CODIGO_CUENTA","NOMBRE","CUENTA_PADRE","ID_NATURALEZA",
                        "ID_TIPO_CUENTA","NIVEL_CUENTA","PERMITE MOVIMIENTOS","ESTADO"].map((col) => (
                        <span key={col} className="inline-flex items-center px-2.5 py-1 rounded-lg
                          bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700
                          text-[11px] font-mono font-medium text-gray-600 dark:text-gray-400">
                          {col}
                        </span>
                      ))}
                    </div>
                    <button onClick={handleDownload}
                      className="mt-auto flex items-center justify-center gap-2 w-full py-3 rounded-xl
                        bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-semibold transition-all">
                      <DocumentArrowDownIcon className="h-4 w-4" />
                      Descargar plantilla .xlsx
                    </button>
                  </div>
                </Card>

                {/* Panel 2 — Subir */}
                <Card className="overflow-hidden shadow-md shadow-gray-200/80 dark:shadow-none
                  hover:shadow-xl hover:shadow-emerald-200/60 hover:-translate-y-1 transition-all duration-200">
                  <div className="h-1 w-full bg-emerald-500" />
                  <div className="p-7 flex flex-col gap-5">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                        <CloudArrowUpIcon className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-emerald-600 dark:text-emerald-400">Paso 02</p>
                        <h3 className="text-base font-semibold text-gray-900 dark:text-white mt-0.5">
                          Sube el archivo completado
                        </h3>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                      Una vez completado el plano, cárgalo aquí. Los códigos existentes serán{" "}
                      <strong className="text-gray-700 dark:text-gray-300">actualizados</strong>;
                      los nuevos serán <strong className="text-gray-700 dark:text-gray-300">creados</strong>.{" "}
                      Asegúrate de que las cuentas padre aparezcan <strong className="text-gray-700 dark:text-gray-300">antes</strong> que sus hijas.
                    </p>
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      className={`flex-1 min-h-[130px] rounded-xl border-2 border-dashed cursor-pointer
                        flex flex-col items-center justify-center gap-3 transition-all duration-200
                        ${isDragging
                          ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20"
                          : "border-gray-200 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-800/30 hover:border-emerald-300 hover:bg-emerald-50/40 dark:hover:bg-emerald-900/10"
                        }`}
                    >
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                        isDragging ? "bg-emerald-100 scale-110" : "bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700"
                      }`}>
                        <CloudArrowUpIcon className={`h-5 w-5 ${isDragging ? "text-emerald-500" : "text-gray-400"}`} />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          {isDragging ? "Suelta el archivo aquí" : "Arrastra tu archivo aquí"}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">o haz clic para explorar — <span className="font-mono">.xlsx</span></p>
                      </div>
                    </div>
                    <input ref={fileInputRef} type="file" accept=".xlsx,.xls"
                           onChange={handleFileChange} className="hidden" />
                  </div>
                </Card>
              </div>
            </motion.div>
          )}

          {/* ══ PASO 2: Preview ══ */}
          {step === "preview" && (
            <motion.div key="preview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="space-y-4">

              {/* Barra de acciones */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                  <DocumentTextIcon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <span className="text-xs font-mono text-gray-600 dark:text-gray-300 max-w-[200px] truncate">{fileName}</span>
                </div>
                <div className="flex items-center gap-2">
                  {counts.nueva > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
                      bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />{counts.nueva} nuevas
                    </span>
                  )}
                  {counts.actualizar > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
                      bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300 border border-sky-200 dark:border-sky-800/50">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />{counts.actualizar} a actualizar
                    </span>
                  )}
                  {counts.error > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
                      bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border border-red-200 dark:border-red-800/50">
                      <ExclamationCircleIcon className="h-3.5 w-3.5" />{counts.error} con errores
                    </span>
                  )}
                </div>
                <div className="flex-1" />
                <button onClick={reset}
                  className="px-4 py-2 text-sm rounded-xl border border-gray-300 dark:border-gray-600
                    text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors">
                  Cambiar archivo
                </button>
                <button onClick={handleConfirm}
                  disabled={isProcessing || counts.nueva + counts.actualizar === 0}
                  className="px-5 py-2 text-sm rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50
                    text-white font-semibold transition-all flex items-center gap-2">
                  {isProcessing ? (
                    <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                    </svg>Procesando…</>
                  ) : (
                    <><ArrowUpTrayIcon className="h-4 w-4" />Confirmar carga</>
                  )}
                </button>
              </div>

              {/* Tabla */}
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700">
                        {["#","Estado","Código","Nombre","Padre","Naturaleza","Tipo","Nivel","Mov.","Estado cuenta","Errores"].map((h) => (
                          <th key={h} className="text-left px-3 py-3 font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {preview.map((row) => {
                        const cfg = STATUS_CFG[row.status];
                        return (
                          <tr key={row._rowNum} className={`transition-colors ${cfg.row}`}>
                            <td className="px-3 py-2.5 text-gray-400 font-mono tabular-nums">{row._rowNum}</td>
                            <td className="px-3 py-2.5">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] ${cfg.badge}`}>
                                {row.status === "error" && <ExclamationCircleIcon className="h-3 w-3" />}
                                {cfg.label}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <code className="text-[11px] bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded-lg border border-gray-200 dark:border-gray-700">
                                {row.codigo_cuenta || "—"}
                              </code>
                            </td>
                            <td className="px-3 py-2.5 max-w-[160px]">
                              <p className="font-medium text-gray-800 dark:text-gray-200 truncate" title={row.nombre}>{row.nombre || "—"}</p>
                            </td>
                            <td className="px-3 py-2.5">
                              {row.cuenta_padre
                                ? <code className="text-[11px] bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">{row.cuenta_padre}</code>
                                : <span className="text-gray-300 dark:text-gray-600">—</span>}
                            </td>
                            <td className="px-3 py-2.5">
                              {row.naturaleza
                                ? <span className="px-2 py-0.5 rounded-lg bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 text-[11px] font-medium">{row.naturaleza}</span>
                                : <span className="text-gray-300 dark:text-gray-600">—</span>}
                            </td>
                            <td className="px-3 py-2.5">
                              {row.tipo_cuenta
                                ? <span className="px-2 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 text-[11px] font-medium">{row.tipo_cuenta}</span>
                                : <span className="text-gray-300 dark:text-gray-600">—</span>}
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-[11px] font-medium">
                                {row.nivel_cuenta || "—"}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                                row.permite_movimientos
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                                  : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                              }`}>{row.permite_movimientos ? "Sí" : "No"}</span>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                                row.is_active
                                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                                  : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                              }`}>{row.is_active ? "Activa" : "Inactiva"}</span>
                            </td>
                            <td className="px-3 py-2.5 min-w-[180px]">
                              {row.errors.length > 0
                                ? <ul className="space-y-1">{row.errors.map((e, i) => (
                                    <li key={i} className="flex items-start gap-1 text-red-600 dark:text-red-400">
                                      <ExclamationCircleIcon className="h-3 w-3 mt-0.5 flex-shrink-0" />{e}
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
                <div className="px-4 py-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {counts.error > 0 && (
                      <span className="text-amber-600 dark:text-amber-400 font-medium mr-1">
                        {counts.error} {counts.error === 1 ? "fila omitida." : "filas omitidas."}
                      </span>
                    )}
                    Total a procesar: <strong className="text-gray-700 dark:text-gray-200">{counts.nueva + counts.actualizar}</strong> cuentas.
                  </p>
                </div>
              </Card>
            </motion.div>
          )}

          {/* ══ Resultado ══ */}
          {step === "done" && result && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3 }}>
              <Card className="overflow-hidden">
                <div className="h-1 w-full bg-gradient-to-r from-emerald-400 to-blue-500" />
                <div className="py-14 px-8 flex flex-col items-center gap-6 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                    <CheckCircleIcon className="h-9 w-9 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Carga completada</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5">El PUC se importó correctamente.</p>
                  </div>
                  <div className="grid grid-cols-3 gap-4 w-full max-w-sm">
                    {[
                      { label: "Creadas",      value: result.creadas,      color: "emerald" },
                      { label: "Actualizadas", value: result.actualizadas, color: "blue"    },
                      { label: "Errores",      value: result.errores,      color: "red"     },
                    ].map(({ label, value, color }) => (
                      <div key={label} className={`flex flex-col items-center py-5 px-3 rounded-2xl border
                        bg-${color}-50 dark:bg-${color}-900/20 border-${color}-100 dark:border-${color}-800/40`}>
                        <span className={`text-4xl font-bold tabular-nums text-${color}-600 dark:text-${color}-400`}>{value}</span>
                        <span className={`text-xs font-medium mt-1.5 text-${color}-600 dark:text-${color}-400`}>{label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 mt-2">
                    <button onClick={reset}
                      className="px-5 py-2.5 text-sm rounded-xl border border-gray-300 dark:border-gray-600
                        text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 font-medium transition-colors">
                      Nueva carga
                    </button>
                    <button onClick={() => navigate("/contabilidad/cuentas")}
                      className="px-6 py-2.5 text-sm rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors">
                      Ver plan de cuentas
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

export default ImportCuentasPage;