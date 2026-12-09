/**
 * exportExcelReporte.ts
 * Genera un reporte Excel profesional del Informe Diario de Asistencia.
 * Misma estructura y colores corporativos que exportarExcelProfesional
 * del kardex de inventario. Requiere: xlsx-js-style
 */

import XLSXStyle from "xlsx-js-style";
import { ReporteDiarioResponse, EstadoReporte } from "./types";

// ─── Helpers de estilo (idénticos al kardex) ──────────────────
const font   = (bold = false, sz = 10, color = "000000") =>
  ({ bold, sz, name: "Calibri", color: { rgb: color } });
const fill   = (rgb: string) => ({ fgColor: { rgb }, patternType: "solid" as const });
const border = (style: "thin" | "medium" = "thin") => ({
  top:    { style, color: { rgb: "BFBFBF" } },
  bottom: { style, color: { rgb: "BFBFBF" } },
  left:   { style, color: { rgb: "BFBFBF" } },
  right:  { style, color: { rgb: "BFBFBF" } },
});
const align = (horizontal: "left" | "center" | "right" = "left", wrapText = false) =>
  ({ horizontal, vertical: "center" as const, wrapText });

// Colores corporativos (mismos del kardex)
const C = {
  azulOscuro:    "1E3A5F",
  azulMedio:     "2E5FA3",
  azulClaro:     "D6E4F0",
  grisOscuro:    "404040",
  grisMedio:     "737373",
  grisClaro:     "F2F2F2",
  blanco:        "FFFFFF",
  puntualBg:     "D6F0E4", puntualTxt:    "155724",
  tolerBg:       "FEF3C7", tolerTxt:      "78350F",
  tardeBg:       "FCE4E4", tardeTxt:      "7F1D1D",
  ausenteBg:     "F1F0EF", ausenteTxt:    "4B4B4B",
};

const colorEstado = (estado: EstadoReporte): { bg: string; txt: string } => ({
  PUNTUAL:    { bg: C.puntualBg, txt: C.puntualTxt },
  TOLERANCIA: { bg: C.tolerBg,   txt: C.tolerTxt   },
  TARDE:      { bg: C.tardeBg,   txt: C.tardeTxt   },
  AUSENTE:    { bg: C.ausenteBg, txt: C.ausenteTxt },
}[estado] ?? { bg: C.grisClaro, txt: C.grisOscuro });

const cell = (
  v: any,
  opts: { bold?: boolean; sz?: number; fontColor?: string; bg?: string;
          hAlign?: "left" | "center" | "right"; borderStyle?: "thin" | "medium";
          wrap?: boolean; italic?: boolean } = {},
) => ({
  v, t: typeof v === "number" ? "n" : "s",
  s: {
    font: { ...font(opts.bold, opts.sz ?? 10, opts.fontColor ?? C.grisOscuro), italic: opts.italic ?? false },
    fill: opts.bg ? fill(opts.bg) : { patternType: "none" as const },
    alignment: align(opts.hAlign ?? "left", opts.wrap ?? false),
    border: border(opts.borderStyle ?? "thin"),
  },
});

// ─── FUNCIÓN PRINCIPAL ────────────────────────────────────────
export const exportarExcelReporteDiario = (
  data: ReporteDiarioResponse,
  periodo: { fechaInicio: string; fechaFin: string },
  empresaNombre: string,
) => {
  const wb = XLSXStyle.utils.book_new();

  const colWidths = [
    { wch: 20 }, // A — Empleado
    { wch: 16 }, // B — Documento
    { wch: 12 }, // C — Hora entrada
    { wch: 12 }, // D — Hora salida
    { wch: 14 }, // E — Estado
    { wch: 22 }, // F — Horario asignado
    { wch: 14 }, // G — Hora programada
    { wch: 20 }, // H — Observaciones
  ];
  const NUM_COLS = colWidths.length;

  const ws: any = {};
  const merges: any[] = [];
  let row = 1;

  const setCell = (r: number, col: number, cellObj: any) => {
    ws[XLSXStyle.utils.encode_cell({ r: r - 1, c: col })] = cellObj;
  };
  const mergeCols = (r: number, c1: number, c2: number) => {
    merges.push({ s: { r: r - 1, c: c1 }, e: { r: r - 1, c: c2 } });
  };
  const rowFull = (bg: string) => {
    for (let c = 0; c < NUM_COLS; c++)
      setCell(row, c, { v: "", t: "s", s: { fill: fill(bg) } });
  };

  // ── Bloque 1: Encabezado ──────────────────────────────────
  setCell(row, 0, {
    v: empresaNombre.toUpperCase(), t: "s",
    s: { font: { bold: true, sz: 16, name: "Calibri", color: { rgb: C.blanco } },
         fill: fill(C.azulOscuro), alignment: align("center") },
  });
  for (let c = 1; c < NUM_COLS; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulOscuro) } });
  mergeCols(row, 0, NUM_COLS - 1);
  row++;

  rowFull(C.azulClaro); row++;

  // ── Bloque 2: Título ──────────────────────────────────────
  setCell(row, 0, {
    v: "INFORME DIARIO DE ASISTENCIA", t: "s",
    s: { font: { bold: true, sz: 14, name: "Calibri", color: { rgb: C.blanco } },
         fill: fill(C.azulOscuro), alignment: align("center") },
  });
  for (let c = 1; c < NUM_COLS; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulOscuro) } });
  mergeCols(row, 0, NUM_COLS - 1);
  row++;
  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s" });
  row++;

  // ── Bloque 3: Ficha del período ───────────────────────────
  const fichaRows: [string, string, string, string][] = [
    ["Período:",        `${periodo.fechaInicio}  al  ${periodo.fechaFin}`,
     "Total registros:", String(data.total_registros)],
    ["Generado el:",    new Date().toLocaleDateString("es-CO", { year: "numeric", month: "long", day: "numeric" }),
     "", ""],
  ];
  for (const [l1, v1, l2, v2] of fichaRows) {
    setCell(row, 0, cell(l1, { bold: true, bg: C.azulClaro, hAlign: "right", sz: 9 }));
    setCell(row, 1, cell(v1, { bg: C.grisClaro, sz: 10 }));
    mergeCols(row, 1, 3);
    setCell(row, 2, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    setCell(row, 3, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    setCell(row, 4, cell(l2, { bold: true, bg: C.azulClaro, hAlign: "right", sz: 9 }));
    setCell(row, 5, cell(v2, { bg: C.grisClaro, sz: 10 }));
    mergeCols(row, 5, 7);
    setCell(row, 6, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    setCell(row, 7, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    row++;
  }
  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s" });
  row++;

  // ── Bloque 4: Encabezado tabla ────────────────────────────
  const headers = ["EMPLEADO", "DOCUMENTO", "H. ENTRADA", "H. SALIDA",
                   "ESTADO", "HORARIO ASIGNADO", "H. PROGRAMADA", "OBSERVACIONES"];
  const hAligns: ("left" | "center" | "right")[] = [
    "left", "center", "center", "center", "center", "left", "center", "left",
  ];
  const TABLA_INICIO = row;
  headers.forEach((h, c) => {
    setCell(row, c, {
      v: h, t: "s",
      s: { font: { bold: true, sz: 10, name: "Calibri", color: { rgb: C.blanco } },
           fill: fill(C.azulOscuro), alignment: align(hAligns[c]), border: border("medium") },
    });
  });
  row++;

  // ── Bloque 5: Filas de datos ──────────────────────────────
  for (const f of data.filas) {
    const { bg, txt } = colorEstado(f.estado);
    setCell(row, 0, cell(f.nombre_empleado,   { bg, fontColor: txt }));
    setCell(row, 1, cell(f.numero_documento,  { bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 2, cell(f.hora_entrada || "—", { bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 3, cell(f.hora_salida  || "—", { bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 4, cell(f.estado,            { bg, fontColor: txt, bold: true, hAlign: "center" }));
    setCell(row, 5, cell(f.horario_asignado || "—", { bg, fontColor: txt }));
    setCell(row, 6, cell(f.hora_programada  || "—", { bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 7, cell(f.observaciones    || "—", { bg, fontColor: txt }));
    row++;
  }

  // ── Bloque 6: Separador y totales ─────────────────────────
  rowFull(C.azulClaro); row++;
  const resumen: Record<string, number> = { PUNTUAL: 0, TOLERANCIA: 0, TARDE: 0, AUSENTE: 0 };
  data.filas.forEach(f => { if (resumen[f.estado] !== undefined) resumen[f.estado]++; });

  setCell(row, 0, {
    v: "RESUMEN", t: "s",
    s: { font: { bold: true, sz: 11, name: "Calibri", color: { rgb: C.blanco } },
         fill: fill(C.azulOscuro), alignment: align("center"), border: border("medium") },
  });
  mergeCols(row, 0, 3);
  for (let c = 1; c <= 3; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulOscuro), border: border("medium") } });
  setCell(row, 4, { v: `Puntuales: ${resumen.PUNTUAL}`,     t: "s", s: { font: { bold: true, sz: 10, name: "Calibri", color: { rgb: C.puntualTxt } }, fill: fill(C.puntualBg), alignment: align("center"), border: border("medium") } });
  setCell(row, 5, { v: `Tolerancia: ${resumen.TOLERANCIA}`, t: "s", s: { font: { bold: true, sz: 10, name: "Calibri", color: { rgb: C.tolerTxt   } }, fill: fill(C.tolerBg),   alignment: align("center"), border: border("medium") } });
  setCell(row, 6, { v: `Tardes: ${resumen.TARDE}`,          t: "s", s: { font: { bold: true, sz: 10, name: "Calibri", color: { rgb: C.tardeTxt   } }, fill: fill(C.tardeBg),   alignment: align("center"), border: border("medium") } });
  setCell(row, 7, { v: `Ausentes: ${resumen.AUSENTE}`,      t: "s", s: { font: { bold: true, sz: 10, name: "Calibri", color: { rgb: C.ausenteTxt } }, fill: fill(C.ausenteBg), alignment: align("center"), border: border("medium") } });
  row++;

  // ── Configuración final ───────────────────────────────────
  ws["!ref"]    = XLSXStyle.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: row, c: NUM_COLS - 1 } });
  ws["!cols"]   = colWidths;
  ws["!merges"] = merges;
  ws["!rows"]   = [];
  for (let i = 0; i < row; i++) {
    if (i === 0)                     ws["!rows"][i] = { hpt: 28 };
    else if (i === TABLA_INICIO - 1) ws["!rows"][i] = { hpt: 20 };
    else                             ws["!rows"][i] = { hpt: 16 };
  }
  ws["!freeze"] = { xSplit: 0, ySplit: TABLA_INICIO };

  XLSXStyle.utils.book_append_sheet(wb, ws, "Asistencia");
  XLSXStyle.writeFile(wb, `INFORME_DIARIO_${periodo.fechaInicio}_${periodo.fechaFin}.xlsx`);
};