// ─── Horarios ─────────────────────────────────────────────────────────────────

export interface BloqueHorarioRequest {
  hora_entrada: string;
  hora_salida:  string;
  orden:        number;
}

export interface HorarioRequest {
  codigo:             string;
  nombre:             string;
  descripcion?:       string;
  minutos_tolerancia: number;
  activo:             boolean;
  bloques:            BloqueHorarioRequest[];
}

export interface HorarioResponse {
  id:                 number;
  codigo:             string;
  nombre:             string;
  minutos_tolerancia: number;
  activo:             boolean;
  fecha_creacion:     string;
}

export interface BloqueHorarioResponse {
  id:           number;
  id_horario:   number;
  hora_entrada: string;
  hora_salida:  string;
  orden:        number;
  activo:       boolean;
}

export interface HorarioResponseFull {
  id:                 number;
  codigo:             string;
  nombre:             string;
  descripcion:        string;
  minutos_tolerancia: number;
  activo:             boolean;
  fecha_creacion:     string;
  bloques:            BloqueHorarioResponse[];
}

// ─── Asignación ───────────────────────────────────────────────────────────────

export interface AsignacionHorarioRequest {
  id_horario:    number;
  id_tercero:    number;
  fecha_inicio:  string;
  observaciones?: string;
}

export interface AsignacionResponse {
  id_horario:   number;
  id_tercero:   number;
  fecha_inicio: string;
}

// ─── Cambio de estado ─────────────────────────────────────────────────────────

export interface CambioEstadoHorarioRequest {
  activo: boolean;
}

// ─── Empleado (resultado de búsqueda) ─────────────────────────────────────────

export interface EmpleadoSearchResult {
  id_tercero:       number;
  nombre:           string;
  numero_documento: string;
  cargo?:           string;
}

// ─── Asignaciones listado ─────────────────────────────────────────────────────
 
export interface AsignacionHorarioResponse {
  id:               number;
  id_tercero:       number;
  nombre_tercero:   string;
  numero_documento: string;
  fecha_inicio:     string;
  observaciones:    string;
}