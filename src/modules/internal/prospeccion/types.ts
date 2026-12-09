// ─── Requests ─────────────────────────────────────────────────────────────────

export interface ScrapingJobRequest {
  keyword: string;
  ciudad:  string;
  limite:  number;
}

// ─── Responses ────────────────────────────────────────────────────────────────

export interface ScrapingJobResponse {
  id_job:            number;
  keyword:           string;
  ciudad:            string;
  total_encontrados: number;
  total_guardados:   number;
  total_duplicados:  number;
  total_errores:     number;
  estado:            string;
}

export interface JobListResponse {
  id:                number;
  keyword:           string;
  ciudad:            string;
  limite:            number;
  estado:            string;
  total_encontrados: number;
  total_guardados:   number;
  total_duplicados:  number;
  total_errores:     number;
  created_at:        string;
  finished_at:       string | null;
}

export interface LeadResponse {
  id:            number;
  id_job:        number;
  nombre:        string;
  tipo_negocio:  string;
  ciudad:        string;
  direccion:     string;
  telefono:      string;
  sitio_web:     string;
  rating:        number;
  total_reviews: number;
  maps_url:      string;
  estado_lead:   string;
  created_at:    string;
}

export interface LeadFilterParams {
  id_job?:    number;
  ciudad?:    string;
  keyword?:   string;
  id_estado?: number;
  page?:      number;
  limit?:     number;
}

export interface LeadExportParams {
  id_job?:    number;
  ciudad?:    string;
  keyword?:   string;
  id_estado?: number;
}