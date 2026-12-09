/**
 * exportarExcel.ts
 * Genera un reporte Excel profesional del Kardex de Inventario.
 * Requiere: npm install xlsx-js-style
 *
 * Estructura del reporte:
 *   - Encabezado corporativo (empresa, logo placeholder, título)
 *   - Ficha del artículo / bodega / período
 *   - Tabla de movimientos con colores por tipo
 *   - Sección de totales
 *   - Pie de página
 */

import XLSXStyle from "xlsx-js-style";
import { KardexResponse, KardexFila } from "./type";

// ─── Tipos internos ───────────────────────────────────────────
interface FilaNorm {
  fila:            number;
  fecha:           string;
  tipo_movimiento: string;
  clase:           string;
  documento:       string;
  referencia:      string;
  entrada:         number;
  salida:          number;
  saldo:           number;
  costo_unitario:  number;
  estado:          string;
  es_anulado:      boolean;
}

interface Totales {
  entradas: number;
  salidas:  number;
  saldo:    number;
}

// ─── Helpers de estilo ────────────────────────────────────────
const font     = (bold = false, sz = 10, color = "000000") => ({ bold, sz, name: "Calibri", color: { rgb: color } });
const fill     = (rgb: string) => ({ fgColor: { rgb }, patternType: "solid" as const });
const border   = (style: "thin" | "medium" = "thin") => ({
  top:    { style, color: { rgb: "BFBFBF" } },
  bottom: { style, color: { rgb: "BFBFBF" } },
  left:   { style, color: { rgb: "BFBFBF" } },
  right:  { style, color: { rgb: "BFBFBF" } },
});
const align    = (horizontal: "left" | "center" | "right" = "left", wrapText = false) =>
  ({ horizontal, vertical: "center" as const, wrapText });

// Colores corporativos
const C = {
  azulOscuro:  "1E3A5F",
  azulMedio:   "2E5FA3",
  azulClaro:   "D6E4F0",
  grisOscuro:  "404040",
  grisMedio:   "737373",
  grisClaro:   "F2F2F2",
  grisBorde:   "D9D9D9",
  blanco:      "FFFFFF",
  // tipos de movimiento
  entradaBg:   "D6F0E4",
  entradaTxt:  "155724",
  bajaBg:      "FCE4E4",
  bajaTxt:     "7F1D1D",
  trasladoSBg: "FEF3C7",
  trasladoSTxt:"78350F",
  trasladoEBg: "DBEAFE",
  trasladoETxt:"1E3A8A",
  despachoBg:  "EDE9FE",
  despachoTxt: "4C1D95",
  saldoBg:     "F1F5F9",
  saldoTxt:    "334155",
  anuladoBg:   "FCE4E4",
  anuladoTxt:  "7F1D1D",
};

// Devuelve bg y txt según la clase del movimiento
const colorClase = (clase: string, esAnulado: boolean): { bg: string; txt: string } => {
  if (esAnulado) return { bg: C.anuladoBg, txt: C.anuladoTxt };
  const map: Record<string, { bg: string; txt: string }> = {
    entrada:          { bg: C.entradaBg,   txt: C.entradaTxt   },
    baja:             { bg: C.bajaBg,      txt: C.bajaTxt      },
    traslado_salida:  { bg: C.trasladoSBg, txt: C.trasladoSTxt },
    traslado_entrada: { bg: C.trasladoEBg, txt: C.trasladoETxt },
    despacho:         { bg: C.despachoBg,  txt: C.despachoTxt  },
    saldo_inicial:    { bg: C.saldoBg,     txt: C.saldoTxt     },
  };
  return map[clase] ?? { bg: C.saldoBg, txt: C.saldoTxt };
};

// Formatea número colombiano con 4 decimales
const fmtNum = (v: number) =>
  new Intl.NumberFormat("es-CO", { minimumFractionDigits: 4, maximumFractionDigits: 4 }).format(v || 0);

const fmtCOP = (v: number) =>
  v > 0
    ? new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 2 }).format(v)
    : "—";

// Crea una celda con estilo completo
const cell = (
  v: any,
  opts: {
    bold?: boolean; sz?: number; fontColor?: string;
    bg?: string; hAlign?: "left" | "center" | "right";
    borderStyle?: "thin" | "medium"; wrap?: boolean;
    italic?: boolean; numFmt?: string;
  } = {},
) => ({
  v,
  t: typeof v === "number" ? "n" : "s",
  s: {
    font: { ...font(opts.bold, opts.sz ?? 10, opts.fontColor ?? C.grisOscuro), italic: opts.italic ?? false },
    fill: opts.bg ? fill(opts.bg) : { patternType: "none" as const },
    alignment: align(opts.hAlign ?? "left", opts.wrap ?? false),
    border: border(opts.borderStyle ?? "thin"),
    ...(opts.numFmt ? { numFmt: opts.numFmt } : {}),
  },
});

const emptyCell = () => ({ v: "", t: "s" as const, s: { border: border() } });

// ─── FUNCIÓN PRINCIPAL ────────────────────────────────────────
export const exportarExcelProfesional = (
  data: KardexResponse,
  filasNorm: FilaNorm[],
  totales: Totales,
) => {
  const { empresa, cabecera } = data;
  const wb = XLSXStyle.utils.book_new();

  // Anchos de columnas (en caracteres)
  const colWidths = [
    { wch: 14 },  // A — Fecha
    { wch: 22 },  // B — Tipo
    { wch: 18 },  // C — Documento
    { wch: 20 },  // D — Referencia
    { wch: 14 },  // E — Entrada
    { wch: 14 },  // F — Salida
    { wch: 14 },  // G — Saldo
    { wch: 18 },  // H — Costo/U
    { wch: 16 },  // I — Estado
  ];
  const NUM_COLS = colWidths.length; // 9 columnas A..I
  const LAST_COL = "I";

  // Construimos la hoja fila por fila
  // ws["A1"] = celda; luego definimos !ref y !merges
  const ws: any = {};
  const merges: any[] = [];
  let row = 1; // 1-based

  const setCell = (r: number, col: number, cellObj: any) => {
    const addr = XLSXStyle.utils.encode_cell({ r: r - 1, c: col });
    ws[addr] = cellObj;
  };

  const mergeCols = (r: number, c1: number, c2: number) => {
    merges.push({ s: { r: r - 1, c: c1 }, e: { r: r - 1, c: c2 } });
  };

  // ── BLOQUE 1: Encabezado corporativo ──────────────────────
  // Fila 1: Razón social (grande, azul oscuro)
  setCell(row, 0, {
    v: empresa.razon_social.toUpperCase(),
    t: "s",
    s: {
      font: { bold: true, sz: 16, name: "Calibri", color: { rgb: C.azulOscuro } },
      fill: fill(C.azulOscuro),
      alignment: align("center"),
    },
  });
  for (let c = 1; c < NUM_COLS; c++) {
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulOscuro) } });
  }
  mergeCols(row, 0, NUM_COLS - 1);
  // Altura fila
  row++;

  // Fila 2: NIT | Ciudad, Departamento
  const nitCiudad = `NIT: ${empresa.nit}-${empresa.dv}   |   ${empresa.ciudad.toUpperCase()}, ${empresa.departamento.toUpperCase()}`;
  setCell(row, 0, {
    v: nitCiudad, t: "s",
    s: { font: font(false, 10, C.blanco), fill: fill(C.azulMedio), alignment: align("center") },
  });
  for (let c = 1; c < NUM_COLS; c++) {
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulMedio) } });
  }
  mergeCols(row, 0, NUM_COLS - 1);
  row++;

  // Fila 3: Dirección | Teléfono
  const dirTel = `${empresa.direccion}${empresa.telefono ? "   |   Tel: " + empresa.telefono : ""}`;
  setCell(row, 0, {
    v: dirTel, t: "s",
    s: { font: font(false, 9, C.blanco), fill: fill(C.azulMedio), alignment: align("center") },
  });
  for (let c = 1; c < NUM_COLS; c++) {
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulMedio) } });
  }
  mergeCols(row, 0, NUM_COLS - 1);
  row++;

  // Fila separadora
  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulClaro) } });
  row++;

  // ── BLOQUE 2: Título del reporte ──────────────────────────
  setCell(row, 0, {
    v: "KARDEX DE INVENTARIO", t: "s",
    s: {
      font: { bold: true, sz: 14, name: "Calibri", color: { rgb: C.blanco } },
      fill: fill(C.azulOscuro),
      alignment: align("center"),
    },
  });
  for (let c = 1; c < NUM_COLS; c++) {
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulOscuro) } });
  }
  mergeCols(row, 0, NUM_COLS - 1);
  row++;

  // Fila separadora
  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s" });
  row++;

  // ── BLOQUE 3: Ficha del artículo (2 columnas visuales) ────
  const fichaRows: [string, string, string, string][] = [
    ["Artículo:",      `${cabecera.codigo_articulo} — ${cabecera.nombre_articulo}`, "Bodega:",  cabecera.nombre_bodega],
    ["Unidad medida:", cabecera.unidad_medida,                                       "Lote:",    cabecera.lote || "Todos los lotes"],
    ["Período:",       `${cabecera.fecha_inicio}  al  ${cabecera.fecha_fin}`,        "Empresa:", empresa.razon_social],
  ];

  for (const [lbl1, val1, lbl2, val2] of fichaRows) {
    // Col A-B: etiqueta izq
    setCell(row, 0, cell(lbl1, { bold: true, bg: C.azulClaro, hAlign: "right", sz: 9 }));
    setCell(row, 1, cell(val1, { bg: C.grisClaro, sz: 10 }));
    mergeCols(row, 1, 3); // A1 merges B-D
    setCell(row, 2, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    setCell(row, 3, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    // Col E-F: etiqueta der
    setCell(row, 4, cell(lbl2, { bold: true, bg: C.azulClaro, hAlign: "right", sz: 9 }));
    setCell(row, 5, cell(val2, { bg: C.grisClaro, sz: 10 }));
    mergeCols(row, 5, 8);
    for (let c = 6; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s", s: { fill: fill(C.grisClaro) } });
    row++;
  }

  // Fila separadora
  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s" });
  row++;

  // ── BLOQUE 4: Encabezado de la tabla ──────────────────────
  const headers = ["FECHA", "TIPO DE MOVIMIENTO", "DOCUMENTO", "REFERENCIA",
                   "ENTRADA", "SALIDA", "SALDO", "COSTO / UNIDAD", "ESTADO"];
  const hAligns: ("left" | "center" | "right")[] = [
    "center", "center", "center", "left",
    "right",  "right",  "right",  "right", "center",
  ];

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

  // ── BLOQUE 5: Filas de datos ───────────────────────────────
  const TABLA_INICIO = row;

  for (const f of filasNorm) {
    const { bg, txt } = colorClase(f.clase, f.es_anulado);
    const esSaldoInicial = f.fila === 0;

    const tipoLabel = f.es_anulado
      ? `${f.tipo_movimiento} ★ ANULADO`
      : f.tipo_movimiento;

    setCell(row, 0, cell(f.fecha,    { bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 1, cell(tipoLabel,  { bg, fontColor: txt, bold: f.fila === 0 }));
    setCell(row, 2, cell(f.documento,{ bg, fontColor: txt, hAlign: "center" }));
    setCell(row, 3, cell(f.referencia || "—", { bg, fontColor: txt }));

    // Entrada
    setCell(row, 4, esSaldoInicial
      ? cell("—", { bg, fontColor: txt, hAlign: "center" })
      : cell(f.entrada > 0 ? fmtNum(f.entrada) : "", { bg, fontColor: C.entradaTxt, bold: f.entrada > 0, hAlign: "right" })
    );
    // Salida
    setCell(row, 5, esSaldoInicial
      ? cell("—", { bg, fontColor: txt, hAlign: "center" })
      : cell(f.salida > 0 ? fmtNum(f.salida) : "", { bg, fontColor: C.bajaTxt, bold: f.salida > 0, hAlign: "right" })
    );
    // Saldo — siempre visible, destacado
    setCell(row, 6, {
      v: fmtNum(f.saldo), t: "s",
      s: {
        font:      { bold: true, sz: 10, name: "Calibri", color: { rgb: C.azulOscuro } },
        fill:      fill(bg),
        alignment: align("right"),
        border:    border("medium"),
      },
    });
    // Costo/U
    setCell(row, 7, cell(f.costo_unitario > 0 ? fmtCOP(f.costo_unitario) : "—",
      { bg, fontColor: txt, hAlign: "right" }));
    // Estado
    setCell(row, 8, cell(esSaldoInicial ? "" : f.estado, { bg, fontColor: txt, hAlign: "center" }));

    row++;
  }

  // ── BLOQUE 6: Fila de totales ──────────────────────────────
  // Fila separadora antes de totales
  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulClaro) } });
  row++;

  // Etiqueta TOTALES DEL PERÍODO
  setCell(row, 0, {
    v: "TOTALES DEL PERÍODO", t: "s",
    s: {
      font:      { bold: true, sz: 11, name: "Calibri", color: { rgb: C.blanco } },
      fill:      fill(C.azulOscuro),
      alignment: align("center"),
      border:    border("medium"),
    },
  });
  mergeCols(row, 0, 3);
  for (let c = 1; c <= 3; c++) {
    setCell(row, c, { v: "", t: "s", s: { fill: fill(C.azulOscuro), border: border("medium") } });
  }

  // Entrada total
  setCell(row, 4, {
    v: fmtNum(totales.entradas), t: "s",
    s: {
      font:      { bold: true, sz: 11, name: "Calibri", color: { rgb: C.entradaTxt } },
      fill:      fill(C.entradaBg),
      alignment: align("right"),
      border:    border("medium"),
    },
  });
  // Salida total
  setCell(row, 5, {
    v: fmtNum(totales.salidas), t: "s",
    s: {
      font:      { bold: true, sz: 11, name: "Calibri", color: { rgb: C.bajaTxt } },
      fill:      fill(C.bajaBg),
      alignment: align("right"),
      border:    border("medium"),
    },
  });
  // Saldo final
  setCell(row, 6, {
    v: fmtNum(totales.saldo), t: "s",
    s: {
      font:      { bold: true, sz: 12, name: "Calibri", color: { rgb: C.blanco } },
      fill:      fill(C.azulOscuro),
      alignment: align("right"),
      border:    border("medium"),
    },
  });
  setCell(row, 7, { v: "", t: "s", s: { fill: fill(C.azulOscuro), border: border("medium") } });
  setCell(row, 8, { v: "", t: "s", s: { fill: fill(C.azulOscuro), border: border("medium") } });
  row++;

  // ── BLOQUE 7: Subtítulos de las cifras totales ────────────
  const subLabels = ["", "", "", "", "Total Entradas", "Total Salidas", "Saldo Final", "", ""];
  subLabels.forEach((lbl, c) => {
    setCell(row, c, {
      v: lbl, t: "s",
      s: {
        font:      { bold: false, sz: 8, italic: true, name: "Calibri", color: { rgb: C.grisMedio } },
        alignment: align("right"),
      },
    });
  });
  row++;

  // ── BLOQUE 8: Nota al pie ──────────────────────────────────
  for (let c = 0; c < NUM_COLS; c++) setCell(row, c, { v: "", t: "s" });
  row++;

  const nota = `Nota: Los movimientos marcados como ANULADO aparecen registrados pero no afectan los saldos ni los totales. ` +
    `Generado el ${new Date().toLocaleDateString("es-CO", { year: "numeric", month: "long", day: "numeric" })}.`;
  setCell(row, 0, {
    v: nota, t: "s",
    s: {
      font:      { bold: false, sz: 8, italic: true, name: "Calibri", color: { rgb: C.grisMedio } },
      alignment: align("left", true),
    },
  });
  mergeCols(row, 0, NUM_COLS - 1);

  // ── Configuración final de la hoja ────────────────────────
  ws["!ref"]    = XLSXStyle.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: row, c: NUM_COLS - 1 } });
  ws["!cols"]   = colWidths;
  ws["!merges"] = merges;

  // Alturas de filas (en puntos)
  ws["!rows"] = [];
  for (let i = 0; i < row; i++) {
    if (i === 0)                          ws["!rows"][i] = { hpt: 28 }; // Razón social
    else if (i === 1 || i === 2)          ws["!rows"][i] = { hpt: 18 }; // NIT / dirección
    else if (i === 4)                     ws["!rows"][i] = { hpt: 24 }; // Título
    else if (i >= 6 && i <= 8)           ws["!rows"][i] = { hpt: 18 }; // Ficha
    else if (i === TABLA_INICIO - 1)     ws["!rows"][i] = { hpt: 20 }; // Header tabla
    else                                  ws["!rows"][i] = { hpt: 16 }; // Datos
  }

  // Congelar filas hasta el encabezado de tabla
  ws["!freeze"] = { xSplit: 0, ySplit: TABLA_INICIO };

  XLSXStyle.utils.book_append_sheet(wb, ws, "Kardex");

  const filename = `KARDEX_${cabecera.codigo_articulo}_${cabecera.lote !== "Todos los lotes" ? cabecera.lote : "TODOS"}_${cabecera.fecha_inicio}.xlsx`;
  XLSXStyle.writeFile(wb, filename);
};