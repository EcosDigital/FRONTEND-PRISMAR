// ─── Request ──────────────────────────────────────────────────
export interface HistorialAsistenciaRequest {
  id_tercero:   number;
  fecha_inicio: string; // YYYY-MM-DD
  fecha_fin:    string; // YYYY-MM-DD
}

// ─── Empresa ──────────────────────────────────────────────────
export interface EmpresaKardexAsistencia {
  razon_social:  string;
  nit:           string;
  dv:            string;
  direccion:     string;
  ciudad:        string;
  departamento:  string;
  telefono:      string;
  logo_url:      string;
}
 
// ─── Cabecera ─────────────────────────────────────────────────
export interface HistorialAsistenciaCabecera {
  id_tercero:       number;
  nombre_empleado:  string;
  numero_documento: string;
  cargo:            string;
  fecha_inicio:     string;
  fecha_fin:        string;
  total_registros:  number;
}

// ─── Fila ─────────────────────────────────────────────────────
export type EstadoAsistencia = "PUNTUAL" | "TOLERANCIA" | "TARDE" | "SIN_HORARIO";

export interface HistorialAsistenciaFila {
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
  observaciones:      string;
}

// ─── Response completo ────────────────────────────────────────
export interface HistorialAsistenciaResponse {
  empresa:  EmpresaKardexAsistencia;
  cabecera: HistorialAsistenciaCabecera;
  filas:    HistorialAsistenciaFila[];
}

// ─── Resultado búsqueda de empleado ───────────────────────────
export interface EmpleadoSearchResulHistorial {
  id:               number;
  id_tercero:       number;
  nombre:           string;
  numero_documento: string;
  cargo?:           string;
}