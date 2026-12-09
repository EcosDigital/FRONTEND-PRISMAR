import api from "../../../services/axios";
import {
  APIResponse,
  AñoFiscal,
  CreateAñoFiscalRequest,
  RefEstadoAñoFiscal,
  UpdateEstadoAñoFiscalRequest,
} from "./type";

const BASE = "/contabilidad/anos-fiscales";

// GET /contabilidad/anos-fiscales/estados
// Catálogo de estados para poblar selects y resolver etiquetas en UI
export const GetEstadosAñoFiscalApi = async (): Promise<RefEstadoAñoFiscal[]> => {
  const res = await api.get<APIResponse<RefEstadoAñoFiscal[]>>(`${BASE}/estados`);
  return res.data.data ?? [];
};

// GET /contabilidad/anos-fiscales
export const GetAñosFiscalesApi = async (): Promise<AñoFiscal[]> => {
  const res = await api.get<APIResponse<AñoFiscal[]>>(BASE);
  return res.data.data ?? [];
};

// POST /contabilidad/anos-fiscales
export const CreateAñoFiscalApi = async (
  data: CreateAñoFiscalRequest
): Promise<AñoFiscal> => {
  const res = await api.post<APIResponse<AñoFiscal>>(BASE, data);
  return res.data.data!;
};

// PATCH /contabilidad/anos-fiscales/:id/estado
export const UpdateEstadoAñoFiscalApi = async (
  id: number,
  data: UpdateEstadoAñoFiscalRequest
): Promise<AñoFiscal> => {
  const res = await api.patch<APIResponse<AñoFiscal>>(
    `${BASE}/${id}/estado`,
    data
  );
  return res.data.data!;
};