// ─── Espejo de las respuestas del backend (schema.go) ────────────────────────

export interface Agente {
  id: number;
  nombre: string;
  instrucciones: string;
  modelo: string;
  is_active: boolean;
  id_modulo_ref: number | null;
  modulo: string;
  whatsapp_telefono: string;
  whatsapp_conectado: boolean;
}

export interface ChatResponse {
  respuesta: string;
}

export interface AgenteRequest {
  nombre: string;
  instrucciones: string;
  modelo?: string;
  is_active: boolean;
  id_modulo_ref: number | null;
}

export interface Modulo {
  id: number;
  nombre: string;
}
