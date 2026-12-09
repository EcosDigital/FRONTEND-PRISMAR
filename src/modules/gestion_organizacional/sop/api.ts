import api from "@/services/axios";

import {
  APIResponse,
  CatalogoResponse,
  CreateSOPRequest,
  SOP,
  SOPFilters,
  UpdateSOPRequest,
} from "./type";

const BASE = "/organizacion/sop";

// GET /documentacion/sop/catalogos
// Categorías y estados en una sola llamada para poblar selects del formulario.
export const GetCatalogosSOPApi = async (): Promise<CatalogoResponse> => {
  const res = await api.get<APIResponse<CatalogoResponse>>(`${BASE}/catalogos`);
  return res.data.data ?? { categorias: [], estados: [] };
};

// GET /documentacion/sop
// Listado con filtros opcionales — valores vacíos/cero se omiten en la query.
export const GetSOPsApi = async (filters?: Partial<SOPFilters>): Promise<SOP[]> => {
  const params: Record<string, string> = {};
 
  if (filters?.id_categoria) params.id_categoria = String(filters.id_categoria);
  if (filters?.id_estado)    params.id_estado    = String(filters.id_estado);
  if (filters?.area?.trim()) params.area         = filters.area.trim();
  if (filters?.search?.trim()) params.search     = filters.search.trim();
 
  const res = await api.get<APIResponse<SOP[]>>(BASE, { params });
  return res.data.data ?? [];
};
 
// GET /documentacion/sop/:id
export const GetSOPByIdApi = async (id: number): Promise<SOP> => {
  const res = await api.get<APIResponse<SOP>>(`${BASE}/${id}`);
  return res.data.data!;
};

// POST /documentacion/sop
export const CreateSOPApi = async (data: CreateSOPRequest): Promise<SOP> => {
  const res = await api.post<APIResponse<SOP>>(BASE, data);
  return res.data.data!;
};

// PUT /documentacion/sop/:id
export const UpdateSOPApi = async (id: number, data: UpdateSOPRequest): Promise<SOP> => {
  const res = await api.put<APIResponse<SOP>>(`${BASE}/${id}`, data);
  return res.data.data!;
};

// DELETE /documentacion/sop/:id  (soft delete)
export const DeleteSOPApi = async (id: number): Promise<void> => {
  await api.delete(`${BASE}/${id}`);
};
