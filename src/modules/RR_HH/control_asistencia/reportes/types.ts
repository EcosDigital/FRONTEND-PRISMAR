// ─── Estados de asistencia ────────────────────────────────────
export type EstadoReporte = "PUNTUAL" | "TOLERANCIA" | "TARDE" | "AUSENTE";

// ─── Fila del reporte diario ──────────────────────────────────
export interface ReporteDiarioFila {
  id_tercero:       number;
  nombre_empleado:  string;
  numero_documento: string;
  hora_entrada:     string; // HH:MM:SS o "" si ausente
  hora_salida:      string; // HH:MM:SS o "" si ausente
  estado:           EstadoReporte;
  horario_asignado: string;
  hora_programada:  string;
  observaciones:    string;
}

// ─── Response del reporte diario ─────────────────────────────
export interface ReporteDiarioResponse {
  fecha_inicio:    string;
  fecha_fin:       string;
  total_registros: number;
  filas:           ReporteDiarioFila[];
}

// ─── Definición de un tipo de reporte (escalable) ────────────
// Cada reporte declara su endpoint, sus columnas y su comportamiento.
// Para agregar un nuevo reporte solo se agrega un nuevo objeto aquí.
export interface ReporteDefinicion {
  id:          number;
  label:       string;
  descripcion: string;
  endpoint:    string;
}

// ─── Parámetros base compartidos por todos los reportes ───────
export interface ReporteBaseParams {
  fecha_inicio: string;
  fecha_fin:    string;
}

// ─── Acción del reporte ───────────────────────────────────────
export type AccionReporte = "previsualizar" | "descargar";