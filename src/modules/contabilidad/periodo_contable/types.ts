// ─── Catálogos de referencia ──────────────────────────────────────────────────

export interface RefEstadoPeriodo {
  id:          number;
  nombre:      string;
  descripcion: string;
  color:       string;  // 'emerald' | 'gray' | 'amber' | 'red'
}

export interface RefModuloContable {
  id:          number;
  codigo:      string;  // 'FACTURACION' | 'CONTABILIDAD' | ...
  nombre:      string;
  descripcion: string;
  is_active:   boolean;
}

export interface RefEstadoModulo {
  id:          number;
  nombre:      string;
  descripcion: string;
  permite_op:  boolean;
  color:       string;
}

export interface CatalogosResponse {
  estados_periodo: RefEstadoPeriodo[];
  modulos:         RefModuloContable[];
  estados_modulo:  RefEstadoModulo[];
}

// ─── IDs fijos de dominio (coinciden con semillas de BD) ─────────────────────

// Estados de período
export const ESTADO_PERIODO_ABIERTO   = 1;
export const ESTADO_PERIODO_CERRADO   = 2;
export const ESTADO_PERIODO_AJUSTE    = 3;
export const ESTADO_PERIODO_BLOQUEADO = 4;

// Estados de módulo
export const ESTADO_MODULO_ABIERTO      = 1;
export const ESTADO_MODULO_CERRADO      = 2;
export const ESTADO_MODULO_SOLO_LECTURA = 3;
export const ESTADO_MODULO_RESTRINGIDO  = 4;

// Módulos del sistema
export const MODULO_FACTURACION  = 1;
export const MODULO_CONTABILIDAD = 2;
export const MODULO_INVENTARIO   = 3;
export const MODULO_COMPRAS      = 4;
export const MODULO_TESORERIA    = 5;
export const MODULO_NOMINA       = 6;

// ─── Modelo principal ─────────────────────────────────────────────────────────

export interface ControlModuloPeriodo {
  id_modulo:      number;
  codigo_modulo:  string;
  nombre_modulo:  string;
  id_estado:      number;
  estado:         string;
  permite_op:     boolean;
  color:          string;
  notas:          string;
}

export interface PeriodoContable {
  id:           number;
  id_año_fiscal: number;
  año_fiscal:   number;
  empresa_id:   number;
  numero_mes:   number;      // 1..12
  nombre_mes:   string;      // 'Enero'...'Diciembre'
  fecha_inicio: string;      // "DD/MM/YYYY"
  fecha_fin:    string;      // "DD/MM/YYYY"
  id_estado:    number;      // FK → ref_estado_periodo.id
  estado:       string;      // nombre resuelto por JOIN
  color_estado: string;      // sugerencia de color UI
  notas:        string;
  modulos:      ControlModuloPeriodo[];
  created_at:   string;
  updated_at:   string;
}

// ─── Requests ─────────────────────────────────────────────────────────────────

export interface GenerarPeriodosRequest {
  id_año_fiscal: number;
}

export interface UpdateEstadoPeriodoRequest {
  id_estado: number;
  notas?:    string;
}

export interface UpdateEstadoModuloPeriodoRequest {
  id_estado_modulo: number;
  notas?:           string;
}

// ─── Validación centralizada ──────────────────────────────────────────────────

export interface ValidacionOperacionResponse {
  puede:      boolean;
  motivo?:    string;
  id_periodo?: number;
  id_estado?:  number;
}

// ─── Envoltorio HTTP ──────────────────────────────────────────────────────────

export interface APIResponse<T = unknown> {
  success:  boolean;
  message?: string;
  data?:    T;
}


export interface AñoFiscal {
  id:        number;
  year:      number;
  id_estado: number;
  estado:    string;
}

export const ESTADO_ABIERTO = 1;