/** ─── TICKETS ─────────────────────────────────────────────────────────────── */

export interface TicketRequest {
  titulo: string;
  descripcion: string;
  id_nivel: number;
  id_origen: number;
  contacto_nombre: string;
  contacto_email?: string;
  contacto_telefono?: string;
}

export interface TicketResponse {
  id: number;
  titulo: string;
  descripcion: string;
  id_nivel: number;
  nivel: string;
  color_nivel: string;
  id_estado: number;
  estado: string;
  color_estado: string;
  id_origen: number;
  origen: string;
  id_tenant: number | null;
  fecha_entrega: string;
  contacto_nombre: string;
  contacto_email: string;
  contacto_telefono: string;
  created_at: string;
}

export interface TicketFiltros {
  id_estado?: number;
  id_nivel?: number;
  id_origen?: number;
  id_colaborador?: number;
  numero?: string;
  solo_asignados?: boolean;
  // Paginación
  pagina?: number;
  per_pagina?: number;
}

/** Respuesta paginada del listado de tickets */
export interface PaginatedTickets {
  data: TicketResponse[];
  total: number;
  pagina: number;
  per_pagina: number;
  paginas: number;
}

/** ─── GESTIONES (historial) ──────────────────────────────────────────────── */

export interface GestionRequest {
  comentario: string;
  id_estado_nuevo: number;
}

export interface GestionResponse {
  id: number;
  id_ticket: number;
  comentario: string;
  id_estado_anterior: number;
  estado_anterior: string;
  color_anterior: string;
  id_estado_nuevo: number;
  estado_nuevo: string;
  color_nuevo: string;
  id_autor: number;
  autor: string;
  created_at: string;
}

/** ─── ASIGNACIÓN ─────────────────────────────────────────────────────────── */

export interface AsignacionRequest {
  id_colaboradores: number[];
  tarea?: string;
}

export interface AsignadoResponse {
  id: number;
  id_ticket: number;
  id_colaborador: number;
  nombre: string;
  tarea: string;
  created_at: string;
}

/** ─── NOTAS INTERNAS ─────────────────────────────────────────────────────── */

export type TipoNota = 'NOTE' | 'TASK';
export type VisibilidadNota = 'INTERNAL' | 'ADMIN';

export interface NotaInternaRequest {
  tipo: TipoNota;
  contenido: string;
  id_asignado?: number;
  visibilidad?: VisibilidadNota;
}

export interface NotaInternaResponse {
  id: number;
  id_ticket: number;
  tipo: TipoNota;
  contenido: string;
  is_completada: boolean | null;
  completada_en: string | null;
  id_asignado: number | null;
  nombre_asignado: string | null;
  visibilidad: VisibilidadNota;
  created_at: string;
  autor: string;
}

/** ─── ESTADÍSTICAS GLOBALES ─────────────────────────────────────────────── */

/** Un contador por estado, independiente de filtros de la lista */
export interface StatGlobal {
  id: number;
  nombre: string;
  color_hex: string;
  total: number;
}

/**
 * Respuesta completa del endpoint GET /gestiones/stats.
 * Usar ÚNICAMENTE para las tarjetas superiores de estadísticas.
 * NUNCA calcular estas métricas a partir del array de tickets filtrado.
 */
export interface StatsGlobales {
  por_estado: StatGlobal[];
  vencidos: number;
  sin_asignar: number;
  creados_hoy: number;
}

/** ─── REF TABLES ─────────────────────────────────────────────────────────── */

export interface RefItem {
  id: number;
  nombre: string;
  color_hex?: string;
  orden?: number;
}

export interface ColaboradorItem {
  id: number;
  nombre: string;
}