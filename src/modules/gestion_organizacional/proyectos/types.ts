// ─── Catálogos de referencia ──────────────────────────────────────────────────

export interface RefEstadoProyecto {
  id:       number;
  nombre:   string;
  color:    string;
  es_activo: boolean;
}

export interface RefPrioridadProyecto {
  id:       number;
  nombre:   string;
  color:    string;
  es_activo: boolean;
}

export interface CatalogoResponse {
  estados:     RefEstadoProyecto[];
  prioridades: RefPrioridadProyecto[];
}

// IDs fijos — coinciden con la semilla de la base de datos
export const ESTADO_PLANEACION  = 1;
export const ESTADO_EN_PROGRESO = 2;
export const ESTADO_EN_PAUSA    = 3;
export const ESTADO_FINALIZADO  = 4;
export const ESTADO_CANCELADO   = 5;

export const PRIORIDAD_BAJA    = 1;
export const PRIORIDAD_MEDIA   = 2;
export const PRIORIDAD_ALTA    = 3;
export const PRIORIDAD_CRITICA = 4;

// ─── Modelo principal: Proyecto ───────────────────────────────────────────────

export interface Proyecto {
  id:              number;
  codigo:          string;
  nombre:          string;
  descripcion:     string;
  fecha_inicio:    string;       // "YYYY-MM-DD"
  fecha_fin:       string | null;
  id_estado:       number;
  estado:          string;
  color_estado:    string;
  id_prioridad:    number;
  prioridad:       string;
  color_prioridad: string;
  id_responsable:  number;
  creado_en:       string;       // "DD/MM/YYYY"
  actualizado_en:  string;       // "DD/MM/YYYY HH:MM"
}

// ─── Modelo: Parte Interesada ─────────────────────────────────────────────────

export interface ParteInteresada {
  id:            number;
  id_proyecto:   number;
  nombre:        string;
  rol:           string;
  organizacion:  string;
  correo:        string;
  telefono:      string;
  observaciones: string;
  creado_en:     string;
  actualizado_en: string;
}

// ─── Modelo: Comentario (Bitácora) ────────────────────────────────────────────

export interface Comentario {
  id:              number;
  id_proyecto:     number;
  fecha_actividad: string;  // "YYYY-MM-DD"
  comentario:      string;  // contenido markdown
  creado_por:      number;
  creado_en:       string;
  evidencias:      Evidencia[];
}

// ─── Modelo: Evidencia ────────────────────────────────────────────────────────

export interface Evidencia {
  id:             number;
  id_comentario:  number;
  nombre_archivo: string;
  ruta_archivo:   string;
  id_tipo:        number;
  tipo_evidencia: string;
  subido_en:      string;
}

// ─── Requests: Proyectos ──────────────────────────────────────────────────────

export interface CrearProyectoRequest {
  codigo:        string;
  nombre:        string;
  descripcion:   string;
  fecha_inicio:  string;
  fecha_fin?:    string;
  id_prioridad:  number;
  id_responsable: number;
}

export interface ActualizarProyectoRequest {
  nombre:        string;
  descripcion:   string;
  fecha_inicio:  string;
  fecha_fin?:    string;
  id_estado:     number;
  id_prioridad:  number;
  id_responsable: number;
}

export interface FiltrosProyecto {
  id_estado:     number;   // 0 = todos
  id_prioridad:  number;   // 0 = todos
  id_responsable: number;  // 0 = todos
  busqueda:      string;
}

// ─── Requests: Partes interesadas ─────────────────────────────────────────────

export interface CrearParteInteresadaRequest {
  id_proyecto:   number;
  nombre:        string;
  rol:           string;
  organizacion:  string;
  correo:        string;
  telefono:      string;
  observaciones: string;
}

export interface ActualizarParteInteresadaRequest {
  nombre:        string;
  rol:           string;
  organizacion:  string;
  correo:        string;
  telefono:      string;
  observaciones: string;
}

// ─── Requests: Comentarios ────────────────────────────────────────────────────

export interface CrearComentarioRequest {
  id_proyecto:     number;
  fecha_actividad: string;  // "YYYY-MM-DD"
  comentario:      string;  // markdown
}

// ─── Requests: Evidencias ─────────────────────────────────────────────────────

export interface CrearEvidenciaRequest {
  id_comentario:  number;
  nombre_archivo: string;
  ruta_archivo:   string;
  id_tipo:        number;
}

// ─── Envoltorio de respuesta HTTP ─────────────────────────────────────────────

export interface APIResponse<T = unknown> {
  success:  boolean;
  message?: string;
  data?:    T;
}