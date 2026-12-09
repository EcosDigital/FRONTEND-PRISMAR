import api from "../../../../services/axios";
import { ReporteBaseParams, ReporteDiarioResponse } from "./types";

// ─── Reporte diario de asistencia ────────────────────────────
// GET /control-asistencia/reporte-diario?fecha_inicio=&fecha_fin=
export const GetReporteDiarioApi = async (
  params: ReporteBaseParams,
): Promise<ReporteDiarioResponse> => {
  const res = await api.get("/RRHH/reportes/diario", { params });
  return res.data;
};

// ─── Descarga Excel del reporte diario ───────────────────────
// GET /control-asistencia/reporte-diario/export?fecha_inicio=&fecha_fin=&formato=excel
export const DescargarReporteDiarioApi = async (
  params: ReporteBaseParams,
): Promise<Blob> => {
  const res = await api.get("/control-asistencia/reporte-diario/export", {
    params: { ...params, formato: "excel" },
    responseType: "blob",
  });
  return res.data;
};

// ─── Helper genérico para invocar el endpoint de cualquier reporte ──
// Permite que ReportesPage llame al endpoint correcto según la definición
// del reporte seleccionado sin hardcodear rutas en la página.
export const GetReporteGenericoApi = async (
  endpoint: string,
  params: ReporteBaseParams,
): Promise<any> => {
  const res = await api.get(endpoint, { params });
  return res.data;
};

export const DescargarReporteGenericoApi = async (
  endpoint: string,
  params: ReporteBaseParams,
): Promise<Blob> => {
  const res = await api.get(`${endpoint}/export`, {
    params: { ...params, formato: "excel" },
    responseType: "blob",
  });
  return res.data;
};