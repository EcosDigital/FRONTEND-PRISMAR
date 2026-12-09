/**
 * exportExcelAsistencia.tsx
 * Genera un reporte Excel profesional del Kardex de Asistencia.
 * Clonado del exportarExcelProfesional del kardex de inventario.
 * Requiere: xlsx-js-style
 */

import XLSXStyle from "xlsx-js-style";
import { HistorialAsistenciaResponse, EstadoAsistencia } from "../types";

// ─── Tipos internos ───────────────────────────────────────────
interface FilaNormAsistencia {
  fila_orden:         number;
  fecha:              string;
  hora:               string;
  dia_semana:         string;
  tipo_marcacion:     string;
  punto_marcacion:    string;
  estado:             EstadoAsistencia;
  horario_asignado:   string;
  hora_programada:    string;
  minutos_diferencia: number;
}

interface TotalesAsistencia {
  puntuales:   number;
  tolerancia:  number;
  tardes:      number;
  sinHorario:  number;
  total:       number;
}

// ─── Helpers de estilo ────────────────────────────────────────
const font     = (bold = false, sz = 10, color = "000000") =>
  ({ bold, sz, name: "Calibri", color: { rgb: color } });
const fill     = (rgb: string) => ({ fgColor: { rgb }, patternType: "solid" as const });
const border   = (style: "thin" | "medium" = "thin") => ({
  top:    { style, color: { rgb: "BFBFBF" } },
  bottom: { style, color: { rgb: "BFBFBF" } },
  left:   { style, color: { rgb: "BFBFBF" } },
  right:  { style, color: { rgb: "BFBFBF" } },
});
const align = (horizontal: "left" | "center" | "right" = "left", wrapText = false) =>
  ({ horizontal, vertical: "center" as const, wrapText });

// Colores corporativos (mismos del kardex de inventario)
const C = {
  azulOscuro:   "1E3A5F",
  azulMedio:    "2E5FA3",
  azulClaro:    "D6E4F0",
  grisOscuro:   "404040",
  grisMedio:    "737373",
  grisClaro:    "F2F2F2",
  grisBorde:    "D9D9D9",
  blanco:       "FFFFFF",
  // estados de asistencia
  puntualBg:    "D6F0E4",
  puntualTxt:   "155724",
  tolerBg:      "FEF3C7",
  tolerTxt:     "78350F",
  tardeBg:      "FCE4E4",
  tardeTxt:     "7F1D1D",
  sinHorarioBg: "F1F5F9",
  sinHorarioTxt:"334155",
};

const colorEstado = (estado: EstadoAsistencia): { bg: string; txt: string } => {
  const map: Record<EstadoAsistencia, { bg: string; txt: string }> = {
    PUNTUAL:     { bg: C.puntualBg,    txt: C.puntualTxt    },
    TOLERANCIA:  { bg: C.tolerBg,      txt: C.tolerTxt      },
    TARDE:       { bg: C.tardeBg,      txt: C.tardeTxt      },
    SIN_HORARIO: { bg: C.sinHorarioBg, txt: C.sinHorarioTxt },
  };
  return map[estado] ?? { bg: C.sinHorarioBg, txt: C.sinHorarioTxt };
};

const cell = (
  v: any,
  opts: {
    bold?: boolean; sz?: number; fontColor?: string;
    bg?: string; hAlign?: "left" | "center" | "right";
    borderStyle?: "thin" | "medium"; wrap?: boolean; italic?: boolean;
  } = {},
) => ({
  v,
  t: typeof v === "number" ? "n" : "s",
  s: {
    font: { ...font(opts.bold, opts.sz ?? 10, opts.fontColor ?? C.grisOscuro), italic: opts.italic ?? false },
    fill: opts.bg ? fill(opts.bg) : { patternType: "none" as const },
    alignment: align(opts.hAlign ?? "left", opts.wrap ?? false),
    border: border(opts.borderStyle ?? "thin"),
  },
});

// ─── FUNCIÓN PRINCIPAL ────────────────────────────────────────
export const exportarExcelAsistencia = (
  data: HistorialAsistenciaResponse,
  filasNorm: FilaNormAsistencia[],
  totales: TotalesAsistencia,
) => {
  const { empresa, cabecera } = data;
  const wb = XLSXStyle.utils.book_new();

  const colWidths = [
    { wch: 13 }, // A — Fecha
    { wch: 10 }, // B — Hora
    { wch: 14 }, // C — Día
    { wch: 20 }, // D — Tipo marcación
    { wch: 22 }, // E — Punto
    { wch: 14 }, // F — Estado
    { wch: 22 }, // G — Horario asignado
    { wch: 14 }, // H — Hora programada
    { wch: 14 }, // I — Diferencia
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

  // ── Bloque 1: Encabezado corporativo ─────────────────────────
  setCell(row, 0, {
    v: empresa.razon_social.toUpperCase(), t: "s",
    s: { font: { bold: true, sz: 16, name: "Calibri", color: { rgb: C.blanco } },
         fill: fill(C.azulOscuro), alignment: align("center") },
  });
  for (let c = 1; c < NUM_COLS; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulOscuro) } });
  mergeCols(row, 0, NUM_COLS - 1);
  row++;

  setCell(row, 0, {
    v: `NIT: ${empresa.nit}-${empresa.dv}   |   ${empresa.ciudad.toUpperCase()}, ${empresa.departamento.toUpperCase()}`,
    t: "s",
    s: { font: font(false, 10, C.blanco), fill: fill(C.azulMedio), alignment: align("center") },
  });
  for (let c = 1; c < NUM_COLS; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulMedio) } });
  mergeCols(row, 0, NUM_COLS - 1);
  row++;

  const dirTel = `${empresa.direccion}${empresa.telefono ? "   |   Tel: " + empresa.telefono : ""}`;
  setCell(row, 0, {
    v: dirTel, t: "s",
    s: { font: font(false, 9, C.blanco), fill: fill(C.azulMedio), alignment: align("center") },
  });
  for (let c = 1; c < NUM_COLS; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulMedio) } });
  mergeCols(row, 0, NUM_COLS - 1);
  row++;

  for (let c = 0; c < NUM_COLS; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulClaro) } });
  row++;

  // ── Bloque 2: Título ─────────────────────────────────────────
  setCell(row, 0, {
    v: "KARDEX DE ASISTENCIA", t: "s",
    s: { font: { bold: true, sz: 14, name: "Calibri", color: { rgb: C.blanco } },
         fill: fill(C.azulOscuro), alignment: align("center") },
  });
  for (let c = 1; c < NUM_COLS; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulOscuro) } });
  mergeCols(row, 0, NUM_COLS - 1);
  row++;

  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s" });
  row++;

  // ── Bloque 3: Ficha del empleado ─────────────────────────────
  const fichaRows: [string, string, string, string][] = [
    ["Empleado:",   cabecera.nombre_empleado,  "Documento:", cabecera.numero_documento],
    ["Cargo:",      cabecera.cargo || "—",     "Empresa:",   empresa.razon_social],
    ["Período:",    `${cabecera.fecha_inicio}  al  ${cabecera.fecha_fin}`, "Total registros:", String(cabecera.total_registros)],
  ];

  for (const [lbl1, val1, lbl2, val2] of fichaRows) {
    setCell(row, 0, cell(lbl1, { bold: true, bg: C.azulClaro, hAlign: "right", sz: 9 }));
    setCell(row, 1, cell(val1, { bg: C.grisClaro, sz: 10 }));
    mergeCols(row, 1, 3);
    setCell(row, 2, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    setCell(row, 3, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    setCell(row, 4, cell(lbl2, { bold: true, bg: C.azulClaro, hAlign: "right", sz: 9 }));
    setCell(row, 5, cell(val2, { bg: C.grisClaro, sz: 10 }));
    mergeCols(row, 5, 8);
    for (let c = 6; c < NUM_COLS; c++)
      setCell(row, c, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    row++;
  }

  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s" });
  row++;

  // ── Bloque 4: Encabezado tabla ───────────────────────────────
  const headers = ["FECHA", "HORA", "DÍA", "TIPO MARCACIÓN", "PUNTO",
                   "ESTADO", "HORARIO ASIGNADO", "HORA PROG.", "DIFERENCIA"];
  const hAligns: ("left" | "center" | "right")[] = [
    "center", "center", "center", "left", "left",
    "center", "left", "center", "center",
  ];

  const TABLA_INICIO = row;

  headers.forEach((h, c) => {
    setCell(row, c, {
      v: h, t: "s",
      s: {
        font:      { bold: true, sz: 10, name: "Calibri", color: { rgb: C.blanco } },
        fill:      fill(C.azulOscuro),
        alignment: align(hAligns[c]),
        border:    border("medium"),
      },
    });
  });
  row++;

  // ── Bloque 5: Filas de datos ─────────────────────────────────
  for (const f of filasNorm) {
    const { bg, txt } = colorEstado(f.estado);
    const difLabel = f.minutos_diferencia > 0
      ? `+${f.minutos_diferencia} min`
      : f.minutos_diferencia < 0
      ? `${f.minutos_diferencia} min`
      : "—";

    setCell(row, 0, cell(f.fecha,              { bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 1, cell(f.hora,               { bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 2, cell(f.dia_semana,         { bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 3, cell(f.tipo_marcacion,     { bg, fontColor: txt }));
    setCell(row, 4, cell(f.punto_marcacion,    { bg, fontColor: txt }));
    setCell(row, 5, cell(f.estado,             { bg, fontColor: txt, bold: true, hAlign: "center" }));
    setCell(row, 6, cell(f.horario_asignado,   { bg, fontColor: txt }));
    setCell(row, 7, cell(f.hora_programada,    { bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 8, cell(difLabel,             { bg, fontColor: txt, hAlign: "center" }));
    row++;
  }

  // ── Bloque 6: Totales ────────────────────────────────────────
  for (let c = 0; c < NUM_COLS; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulClaro) } });
  row++;

  setCell(row, 0, {
    v: "RESUMEN DEL PERÍODO", t: "s",
    s: { font: { bold: true, sz: 11, name: "Calibri", color: { rgb: C.blanco } },
         fill: fill(C.azulOscuro), alignment: align("center"), border: border("medium") },
  });
  mergeCols(row, 0, 4);
  for (let c = 1; c <= 4; c++)
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulOscuro), border: border("medium") } });

  setCell(row, 5, {
    v: `${totales.puntuales} puntuales`, t: "s",
    s: { font: { bold: true, sz: 10, name: "Calibri", color: { rgb: C.puntualTxt } },
         fill: fill(C.puntualBg), alignment: align("center"), border: border("medium") },
  });
  setCell(row, 6, {
    v: `${totales.tolerancia} tolerancia`, t: "s",
    s: { font: { bold: true, sz: 10, name: "Calibri", color: { rgb: C.tolerTxt } },
         fill: fill(C.tolerBg), alignment: align("center"), border: border("medium") },
  });
  setCell(row, 7, {
    v: `${totales.tardes} tarde(s)`, t: "s",
    s: { font: { bold: true, sz: 10, name: "Calibri", color: { rgb: C.tardeTxt } },
         fill: fill(C.tardeBg), alignment: align("center"), border: border("medium") },
  });
  setCell(row, 8, {
    v: `${totales.total} total`, t: "s",
    s: { font: { bold: true, sz: 10, name: "Calibri", color: { rgb: C.blanco } },
         fill: fill(C.azulOscuro), alignment: align("center"), border: border("medium") },
  });
  row++;

  // ── Bloque 7: Nota al pie ─────────────────────────────────────
  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s" });
  row++;

  const nota = `Los estados PUNTUAL, TOLERANCIA y TARDE son calculados por el sistema según el horario asignado al empleado. ` +
    `Generado el ${new Date().toLocaleDateString("es-CO", { year: "numeric", month: "long", day: "numeric" })}.`;
  setCell(row, 0, {
    v: nota, t: "s",
    s: { font: { bold: false, sz: 8, italic: true, name: "Calibri", color: { rgb: C.grisMedio } },
         alignment: align("left", true) },
  });
  mergeCols(row, 0, NUM_COLS - 1);

  // ── Configuración final ───────────────────────────────────────
  ws["!ref"]    = XLSXStyle.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: row, c: NUM_COLS - 1 } });
  ws["!cols"]   = colWidths;
  ws["!merges"] = merges;
  ws["!rows"]   = [];
  for (let i = 0; i < row; i++) {
    if (i === 0)                      ws["!rows"][i] = { hpt: 28 };
    else if (i === 1 || i === 2)      ws["!rows"][i] = { hpt: 18 };
    else if (i === 4)                 ws["!rows"][i] = { hpt: 24 };
    else if (i === TABLA_INICIO - 1)  ws["!rows"][i] = { hpt: 20 };
    else                              ws["!rows"][i] = { hpt: 16 };
  }
  ws["!freeze"] = { xSplit: 0, ySplit: TABLA_INICIO };

  XLSXStyle.utils.book_append_sheet(wb, ws, "Asistencia");

  const filename = `ASISTENCIA_${cabecera.nombre_empleado.replace(/\s+/g, "_")}_${cabecera.fecha_inicio}.xlsx`;
  XLSXStyle.writeFile(wb, filename);
};