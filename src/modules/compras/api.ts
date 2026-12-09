import api from "@/services/axios.ts";
import {
  OrdenCompraRequest, OrdenCompraResponseFull,
  ReferenciasOrden, RefArticuloCompra,
} from "./type";

const BASE = "/compras/ordenes";

export const OrdenesRecentesApi      = (estado?: string) =>
  api.get(BASE, { params: estado ? { estado } : {} });

export const GetOrdenByIDApi         = async (id: number): Promise<OrdenCompraResponseFull> =>
  (await api.get(`${BASE}/${id}`)).data;

export const RegisterOrdenApi        = async (data: OrdenCompraRequest) =>
  (await api.post(BASE, data)).data;

export const UpdateOrdenApi          = async (id: number, data: OrdenCompraRequest) =>
  (await api.put(`${BASE}/${id}`, data)).data;

export const AprobarOrdenApi         = async (id: number) =>
  (await api.post(`${BASE}/${id}/aprobar`)).data;

export const AnularOrdenApi          = async (id: number, motivo: string) =>
  (await api.post(`${BASE}/${id}/anular`, { motivo_anulacion: motivo })).data;

export const SearchOrdenesApi        = async (q: string) =>
  (await api.get(`${BASE}/search`, { params: { q } })).data;

export const GetReferenciasOrdenApi  = async (): Promise<ReferenciasOrden> =>
  (await api.get(`${BASE}/referencias`)).data;

export const SearchArticulosOrdenApi = async (q: string): Promise<RefArticuloCompra[]> =>
  (await api.get(`${BASE}/articulos`, { params: { q } })).data;