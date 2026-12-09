import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { XMarkIcon, ArrowDownTrayIcon, PrinterIcon } from "@heroicons/react/24/outline";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  PDFViewer,
  PDFDownloadLink,
  Image,
} from "@react-pdf/renderer";
import api from "../../../../services/axios";

// ─── Tipos ────────────────────────────────────────────────────
interface EmpresaReporte {
  razon_social:  string;
  nit:           string;
  dv:            string;
  direccion:     string;
  ciudad:        string;
  departamento:  string;
  telefono:      string;
  email:         string;
  logo_url:      string;
}

interface DetalleReporte {
  codigo:        string;
  nombre:        string;
  presentacion:  string;
  unidad_medida: string;
  cantidad:      number;
  valor_unitario: number;
  porcentaje_iva: number;
  valor_iva:     number;
  subtotal:      number;
}

interface EntradaReporteData {
  empresa:            EmpresaReporte;
  id:                 number;
  consecutivo:        number;
  prefijo:            string;
  comprobante:        string;
  fecha_movimiento:   string;
  estado:             string;
  referencia_externa: string;
  observaciones:      string;
  proveedor:          string;
  nit_proveedor:      string;
  direccion_proveedor: string;
  telefono_proveedor: string;
  bodega:             string;
  elaboro:            string;
  detalle:            DetalleReporte[];
  subtotal:           number;
  total_iva:          number;
  total_descuento:    number;
  total_neto:         number;
}

// ─── Utilidades ───────────────────────────────────────────────
const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency", currency: "COP", minimumFractionDigits: 2,
  }).format(v);

const numeroALetras = (num: number): string => {
  // Implementación básica para enteros
  const unidades = ["", "UN", "DOS", "TRES", "CUATRO", "CINCO", "SEIS", "SIETE", "OCHO", "NUEVE",
    "DIEZ", "ONCE", "DOCE", "TRECE", "CATORCE", "QUINCE", "DIECISÉIS", "DIECISIETE", "DIECIOCHO", "DIECINUEVE"];
  const decenas = ["", "", "VEINTE", "TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];
  const centenas = ["", "CIENTO", "DOSCIENTOS", "TRESCIENTOS", "CUATROCIENTOS", "QUINIENTOS",
    "SEISCIENTOS", "SETECIENTOS", "OCHOCIENTOS", "NOVECIENTOS"];

  const entero = Math.floor(num);
  if (entero === 0) return "CERO PESOS";
  if (entero === 100) return "CIEN";

  let resultado = "";
  if (entero >= 1000000) {
    const millones = Math.floor(entero / 1000000);
    resultado += (millones === 1 ? "UN MILLÓN " : `${millones} MILLONES `);
  }
  if (entero >= 1000) {
    const miles = Math.floor((entero % 1000000) / 1000);
    if (miles > 0) resultado += (miles === 1 ? "MIL " : `${miles} MIL `);
  }
  const resto = entero % 1000;
  if (resto >= 100) {
    resultado += centenas[Math.floor(resto / 100)] + " ";
  }
  const restoDecenas = resto % 100;
  if (restoDecenas < 20) {
    resultado += unidades[restoDecenas] + " ";
  } else {
    resultado += decenas[Math.floor(restoDecenas / 10)] + " ";
    if (restoDecenas % 10 > 0) resultado += unidades[restoDecenas % 10] + " ";
  }
  return resultado.trim() + " PESOS";
};

// ─── Estilos PDF ──────────────────────────────────────────────
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 8,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: "#1a1a2e",
    paddingBottom: 10,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  logo: {
    width: 50,
    height: 50,
    objectFit: "contain",
  },
  headerTitle: {
    flex: 1,
  },
  titleText: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#1a1a2e",
    textTransform: "uppercase",
  },
  subtitleText: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: "#1a1a2e",
    marginTop: 2,
  },
  headerRight: {
    alignItems: "flex-end",
    minWidth: 160,
  },
  empresaName: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
    color: "#1a1a2e",
  },
  empresaInfo: {
    fontSize: 7,
    textAlign: "right",
    color: "#444",
    marginTop: 1,
  },

  // Sección datos
  seccion: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 3,
    padding: 6,
  },
  cardTitle: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#6b7280",
    textTransform: "uppercase",
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  fieldRow: {
    flexDirection: "row",
    marginBottom: 2,
    alignItems: "flex-start",
  },
  fieldLabel: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#374151",
    width: 70,
    flexShrink: 0,
  },
  fieldValue: {
    fontSize: 7,
    color: "#1f2937",
    flex: 1,
  },

  // Badge estado
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
  },

  // Tabla artículos
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#1a1a2e",
    paddingVertical: 4,
    paddingHorizontal: 4,
    marginTop: 8,
  },
  tableHeaderText: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    textTransform: "uppercase",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  tableRowAlt: {
    backgroundColor: "#f9fafb",
  },
  tableCell: {
    fontSize: 7.5,
    color: "#374151",
  },

  // Columnas tabla
  colCodigo:     { width: "8%" },
  colNombre:     { width: "32%" },
  colPresent:    { width: "10%" },
  colCantidad:   { width: "8%", textAlign: "right" },
  colValorU:     { width: "13%", textAlign: "right" },
  colPctIva:     { width: "7%", textAlign: "right" },
  colIva:        { width: "11%", textAlign: "right" },
  colSubtotal:   { width: "11%", textAlign: "right" },

  // Totales
  totalesContainer: {
    flexDirection: "row",
    marginTop: 8,
    gap: 8,
  },
  observacionesBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 3,
    padding: 6,
    minHeight: 50,
  },
  totalesBox: {
    width: 200,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 3,
    overflow: "hidden",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  totalRowFinal: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: "#1a1a2e",
  },
  totalLabel: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#374151",
  },
  totalValue: {
    fontSize: 7,
    color: "#374151",
  },
  totalLabelFinal: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },
  totalValueFinal: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },

  // Total en letras
  totalLetras: {
    marginTop: 6,
    padding: 6,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 3,
    backgroundColor: "#f9fafb",
  },
  totalLetrasLabel: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#6b7280",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  totalLetrasValue: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#1a1a2e",
  },

  // Firma
  firmaContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 30,
    paddingTop: 0,
  },
  firmaBox: {
    width: "40%",
    alignItems: "center",
  },
  firmaLinea: {
    borderTopWidth: 1,
    borderTopColor: "#374151",
    width: "100%",
    marginBottom: 4,
  },
  firmaNombre: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#1f2937",
    textAlign: "center",
  },
  firmaRol: {
    fontSize: 6.5,
    color: "#6b7280",
    textAlign: "center",
  },

  // Footer página
  footer: {
    position: "absolute",
    bottom: 20,
    left: 30,
    right: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    paddingTop: 4,
  },
  footerText: {
    fontSize: 6.5,
    color: "#9ca3af",
  },
});

// ─── Documento PDF ────────────────────────────────────────────
const EntradaPDF = ({ data }: { data: EntradaReporteData }) => {
  const numeroDoc = `N° ${String(data.consecutivo).padStart(13, "0")}`;
  const filename  = `ENTRADA_${data.prefijo}-${data.consecutivo}.pdf`;
  const estadoColor = data.estado.toLowerCase() === "ejecutado"
    ? { bg: "#d1fae5", text: "#065f46" }
    : data.estado.toLowerCase() === "anulado"
    ? { bg: "#fee2e2", text: "#991b1b" }
    : { bg: "#e0e7ff", text: "#3730a3" };

  return (
    <Document title={filename}>
      {/* ── Página única — todo en una sola hoja ── */}
      <Page size="A4" style={styles.page}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {data.empresa.logo_url ? (
              <Image src={data.empresa.logo_url} style={styles.logo} />
            ) : null}
            <View style={styles.headerTitle}>
              <Text style={styles.titleText}>ENTRADA DE ARTÍCULOS</Text>
              <Text style={styles.subtitleText}>{numeroDoc}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.empresaName}>{data.empresa.razon_social}</Text>
            <Text style={styles.empresaInfo}>Nit: {data.empresa.nit}-{data.empresa.dv}</Text>
            <Text style={styles.empresaInfo}>{data.empresa.ciudad}({data.empresa.departamento})</Text>
            <Text style={styles.empresaInfo}>{data.empresa.direccion}</Text>
            {data.empresa.telefono && (
              <Text style={styles.empresaInfo}>Tel: {data.empresa.telefono}</Text>
            )}
          </View>
        </View>

        {/* Datos proveedor + documento */}
        <View style={styles.seccion}>
          {/* Proveedor */}
          <View style={[styles.card, { flex: 2 }]}>
            <Text style={styles.cardTitle}>Proveedor</Text>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>PROVEEDOR:</Text>
              <Text style={styles.fieldValue}>{data.proveedor || "—"}</Text>
            </View>
            {data.nit_proveedor && (
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>NIT:</Text>
                <Text style={styles.fieldValue}>{data.nit_proveedor}</Text>
              </View>
            )}
            {data.direccion_proveedor && (
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>DIRECCIÓN:</Text>
                <Text style={styles.fieldValue}>{data.direccion_proveedor}</Text>
              </View>
            )}
            {data.telefono_proveedor && (
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>TELÉFONO:</Text>
                <Text style={styles.fieldValue}>{data.telefono_proveedor}</Text>
              </View>
            )}
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>N° FACTURA:</Text>
              <Text style={styles.fieldValue}>{data.referencia_externa || "—"}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>GENERADA POR:</Text>
              <Text style={styles.fieldValue}>{data.elaboro}</Text>
            </View>
          </View>

          {/* Datos del documento */}
          <View style={[styles.card, { flex: 1 }]}>
            <Text style={styles.cardTitle}>Documento</Text>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>FECHA:</Text>
              <Text style={styles.fieldValue}>{data.fecha_movimiento}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>ESTADO:</Text>
              <View style={[styles.badge, { backgroundColor: estadoColor.bg, marginTop: 1 }]}>
                <Text style={[styles.badgeText, { color: estadoColor.text }]}>
                  {data.estado.toUpperCase()}
                </Text>
              </View>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>ALMACÉN:</Text>
              <Text style={styles.fieldValue}>{data.bodega}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>FECHA FAC:</Text>
              <Text style={styles.fieldValue}>{data.referencia_externa ? data.fecha_movimiento : "—"}</Text>
            </View>
          </View>
        </View>

        {/* Tabla de artículos */}
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, styles.colCodigo]}>CÓDIGO</Text>
          <Text style={[styles.tableHeaderText, styles.colNombre]}>NOMBRE ARTÍCULO</Text>
          <Text style={[styles.tableHeaderText, styles.colPresent]}>PRESENTACIÓN</Text>
          <Text style={[styles.tableHeaderText, styles.colCantidad]}>CANT.</Text>
          <Text style={[styles.tableHeaderText, styles.colValorU]}>VALOR/U</Text>
          <Text style={[styles.tableHeaderText, styles.colPctIva]}>% IVA</Text>
          <Text style={[styles.tableHeaderText, styles.colIva]}>VALOR IVA</Text>
          <Text style={[styles.tableHeaderText, styles.colSubtotal]}>SUBTOTAL</Text>
        </View>

        {data.detalle.map((d, i) => (
          <View key={i} style={[styles.tableRow, i % 2 === 1 ? styles.tableRowAlt : {}]}>
            <Text style={[styles.tableCell, styles.colCodigo]}>{d.codigo}</Text>
            <Text style={[styles.tableCell, styles.colNombre]}>{d.nombre}</Text>
            <Text style={[styles.tableCell, styles.colPresent]}>{d.presentacion || d.unidad_medida}</Text>
            <Text style={[styles.tableCell, styles.colCantidad]}>{d.cantidad}</Text>
            <Text style={[styles.tableCell, styles.colValorU]}>{formatCOP(d.valor_unitario)}</Text>
            <Text style={[styles.tableCell, styles.colPctIva]}>{d.porcentaje_iva}</Text>
            <Text style={[styles.tableCell, styles.colIva]}>{formatCOP(d.valor_iva)}</Text>
            <Text style={[styles.tableCell, styles.colSubtotal]}>{formatCOP(d.subtotal)}</Text>
          </View>
        ))}

        {/* Totales + Observaciones */}
        <View style={styles.totalesContainer}>
          <View style={styles.observacionesBox}>
            <Text style={styles.cardTitle}>Observaciones:</Text>
            <Text style={{ fontSize: 7.5, color: "#374151", marginTop: 2 }}>
              {data.observaciones || ""}
            </Text>
          </View>
          <View style={styles.totalesBox}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>SUBTOTAL:</Text>
              <Text style={styles.totalValue}>{formatCOP(data.subtotal)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>DESCUENTO:</Text>
              <Text style={styles.totalValue}>{formatCOP(data.total_descuento)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>IMPUESTO:</Text>
              <Text style={styles.totalValue}>{formatCOP(data.total_iva)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>RETE FUENTE:</Text>
              <Text style={styles.totalValue}>{formatCOP(0)}</Text>
            </View>
            <View style={styles.totalRowFinal}>
              <Text style={styles.totalLabelFinal}>TOTAL NETO:</Text>
              <Text style={styles.totalValueFinal}>{formatCOP(data.total_neto)}</Text>
            </View>
          </View>
        </View>

        {/* Total en letras */}
        <View style={styles.totalLetras}>
          <Text style={styles.totalLetrasLabel}>Total comprobante:</Text>
          <Text style={styles.totalLetrasValue}>{numeroALetras(data.total_neto)}.</Text>
        </View>

        {/* Firmas — en la misma página después de los totales */}
        <View style={styles.firmaContainer}>
          <View style={styles.firmaBox}>
            <View style={styles.firmaLinea} />
            <Text style={styles.firmaNombre}>{data.elaboro}</Text>
            <Text style={styles.firmaRol}>ELABORÓ</Text>
          </View>
          <View style={styles.firmaBox}>
            <View style={styles.firmaLinea} />
            <Text style={styles.firmaNombre}> </Text>
            <Text style={styles.firmaRol}>REVISÓ</Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>{data.empresa.razon_social} — NIT: {data.empresa.nit}-{data.empresa.dv}</Text>
          <Text style={styles.footerText} render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};

// ─── Modal de previsualización ────────────────────────────────
interface EntradaReporteModalProps {
  idMovimiento: number | null;
  onClose:      () => void;
}

export const EntradaReporteModal: React.FC<EntradaReporteModalProps> = ({
  idMovimiento,
  onClose,
}) => {
  const [data,     setData]     = useState<EntradaReporteData | null>(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  useEffect(() => {
    if (!idMovimiento) return;
    setLoading(true);
    setError("");
    api
      .get(`/inventario/entradas/${idMovimiento}/reporte`)
      .then(res => setData(res.data))
      .catch(() => setError("No se pudo cargar el reporte"))
      .finally(() => setLoading(false));
  }, [idMovimiento]);

  return (
    <AnimatePresence>
      {idMovimiento && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-5xl h-[90vh] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden"
          >
            {/* Header modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              <div className="flex items-center gap-2">
                <PrinterIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Reporte de Entrada
                </p>
                {data && (
                  <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-mono">
                    {data.prefijo}-{data.consecutivo}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {data && (
                  <PDFDownloadLink
                    document={<EntradaPDF data={data} />}
                    fileName={`ENTRADA_${data.prefijo}-${data.consecutivo}.pdf`}
                    className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                  >
                    {({ loading: l }) => (
                      <>
                        {l
                          ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          : <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                        }
                        {l ? "Preparando..." : "Descargar PDF"}
                      </>
                    )}
                  </PDFDownloadLink>
                )}
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Contenido */}
            <div className="flex-1 overflow-hidden">
              {loading && (
                <div className="flex items-center justify-center h-full gap-3 text-gray-500 dark:text-gray-400">
                  <span className="w-6 h-6 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                  Generando reporte...
                </div>
              )}

              {error && (
                <div className="flex items-center justify-center h-full text-red-500 dark:text-red-400 text-sm">
                  {error}
                </div>
              )}

              {!loading && !error && data && (
                <PDFViewer width="100%" height="100%" showToolbar>
                  <EntradaPDF data={data} />
                </PDFViewer>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default EntradaReporteModal;