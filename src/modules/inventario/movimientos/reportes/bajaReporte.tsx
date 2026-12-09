import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { XMarkIcon, ArrowDownTrayIcon, PrinterIcon } from "@heroicons/react/24/outline";
import {
  Document, Page, Text, View, StyleSheet,
  PDFViewer, PDFDownloadLink, Image,
} from "@react-pdf/renderer";
import api from "../../../../services/axios";

interface EmpresaReporteBaja {
  razon_social: string; nit: string; dv: string;
  direccion: string; ciudad: string; departamento: string;
  telefono: string; logo_url: string;
}
interface BajaReporteDetalle {
  codigo: string; nombre: string; unidad_medida: string;
  lote: string; tipo_baja: string; cantidad: number;
  costo_unitario: number; costo_total: number; observacion: string;
}
interface BajaReporteData {
  empresa: EmpresaReporteBaja;
  id: number; consecutivo: number; prefijo: string;
  comprobante: string; fecha_movimiento: string; estado: string;
  bodega: string; referencia_externa: string; observaciones: string;
  elaboro: string; detalle: BajaReporteDetalle[];
  total_unidades: number; total_costo: number;
}

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 2 }).format(v);

const styles = StyleSheet.create({
  page:        { padding: 30, fontSize: 8, fontFamily: "Helvetica", color: "#1a1a1a" },
  header:      { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, borderBottomWidth: 2, borderBottomColor: "#7f1d1d", paddingBottom: 10 },
  headerLeft:  { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  logo:        { width: 50, height: 50, objectFit: "contain" },
  titleText:   { fontSize: 18, fontFamily: "Helvetica-Bold", color: "#7f1d1d", textTransform: "uppercase" },
  subtitleText: { fontSize: 13, fontFamily: "Helvetica-Bold", color: "#7f1d1d", marginTop: 2 },
  headerRight: { alignItems: "flex-end", minWidth: 160 },
  empresaName: { fontSize: 9, fontFamily: "Helvetica-Bold", textAlign: "right", color: "#1a1a2e" },
  empresaInfo: { fontSize: 7, textAlign: "right", color: "#444", marginTop: 1 },
  seccion:     { flexDirection: "row", gap: 8, marginBottom: 8 },
  card:        { flex: 1, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 3, padding: 6 },
  cardTitle:   { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#6b7280", textTransform: "uppercase", marginBottom: 4, letterSpacing: 0.5 },
  fieldRow:    { flexDirection: "row", marginBottom: 2 },
  fieldLabel:  { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#374151", width: 75, flexShrink: 0 },
  fieldValue:  { fontSize: 7, color: "#1f2937", flex: 1 },
  badge:       { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, alignSelf: "flex-start" },
  badgeText:   { fontSize: 7, fontFamily: "Helvetica-Bold" },
  tableHeader:     { flexDirection: "row", backgroundColor: "#7f1d1d", paddingVertical: 4, paddingHorizontal: 4, marginTop: 8 },
  tableHeaderText: { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#ffffff", textTransform: "uppercase" },
  tableRow:    { flexDirection: "row", paddingVertical: 4, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  tableRowAlt: { backgroundColor: "#fff5f5" },
  tableCell:   { fontSize: 7.5, color: "#374151" },
  colCodigo:   { width: "8%" }, colNombre:  { width: "28%" }, colUnidad: { width: "8%" },
  colLote:     { width: "12%" }, colTipo:   { width: "13%" }, colCant:  { width: "8%", textAlign: "right" },
  colCostoU:   { width: "12%", textAlign: "right" }, colCostoT: { width: "11%", textAlign: "right" },
  totalesContainer: { flexDirection: "row", marginTop: 8, gap: 8 },
  observacionesBox: { flex: 1, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 3, padding: 6, minHeight: 50 },
  totalesBox:       { width: 180, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 3, overflow: "hidden" },
  totalRow:         { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  totalRowFinal:    { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, paddingHorizontal: 8, backgroundColor: "#7f1d1d" },
  totalLabel:       { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#374151" },
  totalValue:       { fontSize: 7, color: "#374151" },
  totalLabelFinal:  { fontSize: 8, fontFamily: "Helvetica-Bold", color: "#ffffff" },
  totalValueFinal:  { fontSize: 8, fontFamily: "Helvetica-Bold", color: "#ffffff" },
  firmaContainer: { flexDirection: "row", justifyContent: "space-between", marginTop: 30 },
  firmaBox:    { width: "40%", alignItems: "center" },
  firmaLinea:  { borderTopWidth: 1, borderTopColor: "#374151", width: "100%", marginBottom: 4 },
  firmaNombre: { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#1f2937", textAlign: "center" },
  firmaRol:    { fontSize: 6.5, color: "#6b7280", textAlign: "center" },
  footer:      { position: "absolute", bottom: 20, left: 30, right: 30, flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#e5e7eb", paddingTop: 4 },
  footerText:  { fontSize: 6.5, color: "#9ca3af" },
});

const BajaPDF = ({ data }: { data: BajaReporteData }) => {
  const numeroDoc = `N° ${String(data.consecutivo).padStart(13, "0")}`;
  const filename  = `BAJA_${data.prefijo}-${data.consecutivo}.pdf`;
  const estadoColor = data.estado.toLowerCase() === "ejecutado"
    ? { bg: "#d1fae5", text: "#065f46" }
    : data.estado.toLowerCase() === "anulado"
    ? { bg: "#fee2e2", text: "#991b1b" }
    : { bg: "#e0e7ff", text: "#3730a3" };

  return (
    <Document title={filename}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {data.empresa.logo_url ? <Image src={data.empresa.logo_url} style={styles.logo} /> : null}
            <View>
              <Text style={styles.titleText}>BAJA DE INVENTARIO</Text>
              <Text style={styles.subtitleText}>{numeroDoc}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.empresaName}>{data.empresa.razon_social}</Text>
            <Text style={styles.empresaInfo}>Nit: {data.empresa.nit}-{data.empresa.dv}</Text>
            <Text style={styles.empresaInfo}>{data.empresa.ciudad}({data.empresa.departamento})</Text>
            <Text style={styles.empresaInfo}>{data.empresa.direccion}</Text>
            {data.empresa.telefono && <Text style={styles.empresaInfo}>Tel: {data.empresa.telefono}</Text>}
          </View>
        </View>

        <View style={styles.seccion}>
          <View style={[styles.card, { flex: 2 }]}>
            <Text style={styles.cardTitle}>Información de la baja</Text>
            <View style={styles.fieldRow}><Text style={styles.fieldLabel}>COMPROBANTE:</Text><Text style={styles.fieldValue}>{data.comprobante}</Text></View>
            <View style={styles.fieldRow}><Text style={styles.fieldLabel}>BODEGA:</Text><Text style={styles.fieldValue}>{data.bodega}</Text></View>
            {data.referencia_externa && <View style={styles.fieldRow}><Text style={styles.fieldLabel}>DOC. SOPORTE:</Text><Text style={styles.fieldValue}>{data.referencia_externa}</Text></View>}
            <View style={styles.fieldRow}><Text style={styles.fieldLabel}>GENERADO POR:</Text><Text style={styles.fieldValue}>{data.elaboro}</Text></View>
          </View>
          <View style={[styles.card, { flex: 1 }]}>
            <Text style={styles.cardTitle}>Documento</Text>
            <View style={styles.fieldRow}><Text style={styles.fieldLabel}>FECHA:</Text><Text style={styles.fieldValue}>{data.fecha_movimiento}</Text></View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>ESTADO:</Text>
              <View style={[styles.badge, { backgroundColor: estadoColor.bg, marginTop: 1 }]}>
                <Text style={[styles.badgeText, { color: estadoColor.text }]}>{data.estado.toUpperCase()}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colCodigo]}>CÓDIGO</Text>
          <Text style={[styles.tableHeaderText, styles.colNombre]}>NOMBRE ARTÍCULO</Text>
          <Text style={[styles.tableHeaderText, styles.colUnidad]}>UNIDAD</Text>
          <Text style={[styles.tableHeaderText, styles.colLote]}>LOTE</Text>
          <Text style={[styles.tableHeaderText, styles.colTipo]}>TIPO BAJA</Text>
          <Text style={[styles.tableHeaderText, styles.colCant]}>CANT.</Text>
          <Text style={[styles.tableHeaderText, styles.colCostoU]}>COSTO/U</Text>
          <Text style={[styles.tableHeaderText, styles.colCostoT]}>COSTO TOTAL</Text>
        </View>

        {data.detalle.map((d, i) => (
          <View key={i} style={[styles.tableRow, i % 2 === 1 ? styles.tableRowAlt : {}]}>
            <Text style={[styles.tableCell, styles.colCodigo]}>{d.codigo}</Text>
            <Text style={[styles.tableCell, styles.colNombre]}>{d.nombre}</Text>
            <Text style={[styles.tableCell, styles.colUnidad]}>{d.unidad_medida}</Text>
            <Text style={[styles.tableCell, styles.colLote]}>{d.lote || "Sin lote"}</Text>
            <Text style={[styles.tableCell, styles.colTipo]}>{d.tipo_baja}</Text>
            <Text style={[styles.tableCell, styles.colCant]}>{d.cantidad}</Text>
            <Text style={[styles.tableCell, styles.colCostoU]}>{formatCOP(d.costo_unitario)}</Text>
            <Text style={[styles.tableCell, styles.colCostoT]}>{formatCOP(d.costo_total)}</Text>
          </View>
        ))}

        <View style={styles.totalesContainer}>
          <View style={styles.observacionesBox}>
            <Text style={styles.cardTitle}>Observaciones:</Text>
            <Text style={{ fontSize: 7.5, color: "#374151", marginTop: 2 }}>{data.observaciones || ""}</Text>
          </View>
          <View style={styles.totalesBox}>
            <View style={styles.totalRow}><Text style={styles.totalLabel}>TOTAL UNIDADES:</Text><Text style={styles.totalValue}>{data.total_unidades}</Text></View>
            <View style={styles.totalRowFinal}><Text style={styles.totalLabelFinal}>COSTO TOTAL:</Text><Text style={styles.totalValueFinal}>{formatCOP(data.total_costo)}</Text></View>
          </View>
        </View>

        <View style={styles.firmaContainer}>
          <View style={styles.firmaBox}><View style={styles.firmaLinea} /><Text style={styles.firmaNombre}>{data.elaboro}</Text><Text style={styles.firmaRol}>ELABORÓ</Text></View>
          <View style={styles.firmaBox}><View style={styles.firmaLinea} /><Text style={styles.firmaNombre}> </Text><Text style={styles.firmaRol}>REVISÓ</Text></View>
        </View>

        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>{data.empresa.razon_social} — NIT: {data.empresa.nit}-{data.empresa.dv}</Text>
          <Text style={styles.footerText} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};

interface BajaReporteModalProps { idMovimiento: number | null; onClose: () => void; }

export const BajaReporteModal: React.FC<BajaReporteModalProps> = ({ idMovimiento, onClose }) => {
  const [data,    setData]    = useState<BajaReporteData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  useEffect(() => {
    if (!idMovimiento) return;
    setLoading(true); setError("");
    api.get(`/inventario/bajas/${idMovimiento}/reporte`)
      .then(res => setData(res.data))
      .catch(() => setError("No se pudo cargar el reporte"))
      .finally(() => setLoading(false));
  }, [idMovimiento]);

  return (
    <AnimatePresence>
      {idMovimiento && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-5xl h-[90vh] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              <div className="flex items-center gap-2">
                <PrinterIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Reporte de Baja</p>
                {data && (
                  <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-full text-xs font-mono">
                    {data.prefijo}-{data.consecutivo}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {data && (
                  <PDFDownloadLink
                    document={<BajaPDF data={data} />}
                    fileName={`BAJA_${data.prefijo}-${data.consecutivo}.pdf`}
                    className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors"
                  >
                    {({ loading: l }) => (
                      <>{l ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <ArrowDownTrayIcon className="w-3.5 h-3.5" />}
                      {l ? "Preparando..." : "Descargar PDF"}</>
                    )}
                  </PDFDownloadLink>
                )}
                <button onClick={onClose} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden">
              {loading && <div className="flex items-center justify-center h-full gap-3 text-gray-500"><span className="w-6 h-6 border-2 border-gray-300 border-t-red-500 rounded-full animate-spin" />Generando reporte...</div>}
              {error && <div className="flex items-center justify-center h-full text-red-500 text-sm">{error}</div>}
              {!loading && !error && data && <PDFViewer width="100%" height="100%" showToolbar><BajaPDF data={data} /></PDFViewer>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BajaReporteModal;