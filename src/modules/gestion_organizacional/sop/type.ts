// ─── Catálogos de referencia ──────────────────────────────────────────────────
 
export interface RefCategoriaSOP {
  id:       number;
  nombre:   string;
  is_active: boolean;
}

export interface RefEstadoSOP {
  id:       number;
  nombre:   string;
  color:    string;   // sugerencia semántica del backend (ej: "amber", "emerald")
  is_active: boolean;
}

export interface CatalogoResponse {
  categorias: RefCategoriaSOP[];
  estados:    RefEstadoSOP[];
}

// IDs fijos — coinciden con la semilla de ref_estado_sop
export const ESTADO_DRAFT    = 1;
export const ESTADO_REVIEW   = 2;
export const ESTADO_APPROVED = 3;
export const ESTADO_OBSOLETE = 4;
 
// ─── Modelo principal ─────────────────────────────────────────────────────────
 
export interface SOP {
  id:             number;
  code:           string;
  title:          string;
  id_categoria:   number;
  categoria:      string;  
  area:           string;
  id_estado:      number;
  estado:         string;  
  estado_color:   string; 
  content:        string;
  version:        string;
  effective_date: string;  
  review_date:    string | null;
  created_at:     string;  
  updated_at:     string;
}

// ─── Requests ─────────────────────────────────────────────────────────────────
 
export interface CreateSOPRequest {
  code:           string;
  title:          string;
  id_categoria:   number;
  area:           string;
  content:        string;
  version:        string;
  effective_date: string;   
  review_date?:   string;   
}

export interface UpdateSOPRequest {
  title:          string;
  id_categoria:   number;
  area:           string;
  id_estado:      number;
  content:        string;
  version:        string;
  effective_date: string;
  review_date?:   string;
}

// ─── Filtros del listado ──────────────────────────────────────────────────────
 
export interface SOPFilters {
  id_categoria: number;  // 0 = todos
  id_estado:    number;  // 0 = todos
  area:         string;
  search:       string;
}

// ─── Envoltorio de respuesta HTTP ─────────────────────────────────────────────
 
export interface APIResponse<T = unknown> {
  success:  boolean;
  message?: string;
  data?:    T;
}