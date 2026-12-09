// ─── Catálogo de estados (ref_estado_año_fiscal) ─────────────────────────────

export interface RefEstadoAñoFiscal {
  id:        number;
  nombre:    string;
  is_active: boolean;
}

// IDs fijos que coinciden con la semilla de ref_estado_año_fiscal
export const ESTADO_ABIERTO = 1;
export const ESTADO_CERRADO = 2;

// ─── Modelo principal ─────────────────────────────────────────────────────────

export interface AñoFiscal {
  id:         number;
  year:       number;
  id_estado:  number;  // FK → ref_estado_año_fiscal.id
  estado:     string;  // nombre resuelto por JOIN en el backend
  created_at: string;  // "DD/MM/YYYY"
  updated_at: string;  // "DD/MM/YYYY HH:MM"
}

// ─── Requests ─────────────────────────────────────────────────────────────────

export interface CreateAñoFiscalRequest {
  year: number;
}

export interface UpdateEstadoAñoFiscalRequest {
  id_estado: number; // 1 = Abierto | 2 = Cerrado
}

// ─── Envoltorio de respuesta HTTP ─────────────────────────────────────────────

export interface APIResponse<T = unknown> {
  success:  boolean;
  message?: string;
  data?:    T;
}