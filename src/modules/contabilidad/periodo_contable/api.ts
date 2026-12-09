import api from "../../../services/axios";
import {
  APIResponse,
  AñoFiscal,
  CatalogosResponse,
  GenerarPeriodosRequest,
  PeriodoContable,
  UpdateEstadoModuloPeriodoRequest,
  UpdateEstadoPeriodoRequest,
  ValidacionOperacionResponse,
} from "./types";

const BASE = "/contabilidad/periodos";

// GET /contabilidad/periodos/catalogos
// Retorna todos los catálogos de referencia: estados, módulos y estados de módulo.
export const GetCatalogosPeriodosApi = async (): Promise<CatalogosResponse> => {
  const res = await api.get<APIResponse<CatalogosResponse>>(`${BASE}/catalogos`);
  return res.data.data ?? { estados_periodo: [], modulos: [], estados_modulo: [] };
};

// POST /contabilidad/periodos/generar
// Genera los 12 períodos mensuales para un año fiscal.
export const GenerarPeriodosApi = async (
  data: GenerarPeriodosRequest
): Promise<PeriodoContable[]> => {
  const res = await api.post<APIResponse<PeriodoContable[]>>(`${BASE}/generar`, data);
  return res.data.data ?? [];
};

// GET /contabilidad/periodos/:id_año_fiscal
// Retorna los períodos de un año fiscal con estado y módulos resueltos.
export const GetPeriodosPorAñoApi = async (
  idAñoFiscal: number
): Promise<PeriodoContable[]> => {
  const res = await api.get<APIResponse<PeriodoContable[]>>(`${BASE}/${idAñoFiscal}`);
  return res.data.data ?? [];
};

// PATCH /contabilidad/periodos/:id/estado
// Cambia el estado de un período contable.
export const UpdateEstadoPeriodoApi = async (
  id: number,
  data: UpdateEstadoPeriodoRequest
): Promise<PeriodoContable> => {
  const res = await api.patch<APIResponse<PeriodoContable>>(
    `${BASE}/${id}/estado`,
    data
  );
  return res.data.data!;
};

// PATCH /contabilidad/periodos/:id/modulos/:id_modulo/estado
// Cambia el estado operacional de un módulo en un período.
export const UpdateEstadoModuloPeriodoApi = async (
  idPeriodo: number,
  idModulo: number,
  data: UpdateEstadoModuloPeriodoRequest
): Promise<PeriodoContable> => {
  const res = await api.patch<APIResponse<PeriodoContable>>(
    `${BASE}/${idPeriodo}/modulos/${idModulo}/estado`,
    data
  );
  return res.data.data!;
};

// GET /contabilidad/periodos/validar?modulo=1&fecha=2025-06-15
// Validación centralizada: ¿puede operar un módulo en una fecha?
export const ValidarOperacionApi = async (
  idModulo: number,
  fecha?: string
): Promise<ValidacionOperacionResponse> => {
  const params: Record<string, string> = { modulo: String(idModulo) };
  if (fecha) params.fecha = fecha;
  const res = await api.get<APIResponse<ValidacionOperacionResponse>>(
    `${BASE}/validar`,
    { params }
  );
  return res.data.data ?? { puede: false, motivo: "Error de validación" };
};

export const GetAñosFiscalesApi = async (): Promise<AñoFiscal[]> => {
  const res = await api.get<APIResponse<AñoFiscal[]>>("/contabilidad/anos-fiscales");
  return res.data.data ?? [];
};