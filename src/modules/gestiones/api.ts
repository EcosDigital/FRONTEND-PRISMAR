import api from '../../services/axios';
import {
  TicketRequest,
  TicketFiltros,
  GestionRequest,
  AsignacionRequest,
} from './types';

/** ─── TICKETS ─────────────────────────────────────────────────────────────── */

export const ticketsRecentesApi = async (filtros?: TicketFiltros) => {
  const params = new URLSearchParams();
  if (filtros?.id_estado)      params.append('id_estado',      String(filtros.id_estado));
  if (filtros?.id_nivel)       params.append('id_nivel',       String(filtros.id_nivel));
  if (filtros?.id_origen)      params.append('id_origen',      String(filtros.id_origen));
  if (filtros?.id_colaborador) params.append('id_colaborador', String(filtros.id_colaborador));
  if (filtros?.numero)         params.append('numero',         filtros.numero);
  if (filtros?.solo_asignados) params.append('solo_asignados', 'true');
  // Paginación
  if (filtros?.pagina)         params.append('pagina',         String(filtros.pagina));
  if (filtros?.per_pagina)     params.append('per_pagina',     String(filtros.per_pagina));

  const res = await api.get(`/core/gestiones/tickets?${params.toString()}`);
  return res;
};

export const ticketByIdApi = async (id: number) => {
  const res = await api.get(`/core/gestiones/ticket/${id}`);
  return res.data;
};

export const crearTicketApi = async (data: TicketRequest) => {
  const res = await api.post('/core/gestiones/ticket', data);
  return res.data;
};

/** ─── GESTIONES (historial) ──────────────────────────────────────────────── */

export const gestionesTicketApi = async (ticketId: number) => {
  const res = await api.get(`/core/gestiones/ticket/${ticketId}/gestiones`);
  return res;
};

export const crearGestionApi = async (ticketId: number, data: GestionRequest) => {
  const res = await api.post(`/core/gestiones/ticket/${ticketId}/gestion`, data);
  return res.data;
};

/** ─── ASIGNACIÓN DE COLABORADORES ───────────────────────────────────────── */

/** Asigna uno o más colaboradores a un ticket */
export const asignarColaboradoresApi = async (ticketId: number, data: AsignacionRequest) => {
  const res = await api.post(`/core/gestiones/ticket/${ticketId}/asignar`, data);
  return res.data;
};

/** Elimina la asignación de un colaborador específico */
export const removerColaboradorApi = async (ticketId: number, colabId: number) => {
  const res = await api.delete(`/core/gestiones/ticket/${ticketId}/asignar/${colabId}`);
  return res.data;
};

/** Lista colaboradores asignados a un ticket */
export const asignadosTicketApi = async (ticketId: number) => {
  const res = await api.get(`/core/gestiones/ticket/${ticketId}/asignados`);
  return res;
};

/** ─── ESTADÍSTICAS GLOBALES ─────────────────────────────────────────────── */

/**
 * Devuelve contadores GLOBALES del módulo, independientes de cualquier filtro.
 * Usar SOLO para las tarjetas de estadísticas superiores.
 * NO mezclar con el resultado de ticketsRecentesApi.
 */
export const statsGlobalesApi = async () => {
  const res = await api.get('/core/gestiones/stats');
  return res;
};

/** ─── REF / CATÁLOGOS ───────────────────────────────────────────────────── */

export const nivelesTicketApi = async () => {
  const res = await api.get('/core/ref/gestiones/niveles');
  return res;
};

export const estadosTicketApi = async () => {
  const res = await api.get('/core/ref/gestiones/estados');
  return res;
};

export const origenesTicketApi = async () => {
  const res = await api.get('/gestiones/ref/origenes');
  return res;
};

/** Catálogo de colaboradores disponibles para asignación */
export const colaboradoresApi = async () => {
  const res = await api.get('/core/ref/gestiones/colaboradores');
  return res;
};