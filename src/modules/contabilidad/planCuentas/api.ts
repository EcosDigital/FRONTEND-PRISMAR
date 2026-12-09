import api from "../../../services/axios";
import { CuentaContableRequest, CuentaExportRow, ImportCuentasResponse, PlanoCuentaRow } from "./type";

const BASE = "/contabilidad/cuentas";

export const CuentasRecentesApi = async () => {
  const res = await api.get(BASE);
  return res;
};

export const GetCuentaByIDApi = async (id: number) => {
  const res = await api.get(`${BASE}/${id}`);
  return res.data;
};

export const RegisterCuentaApi = async (data: CuentaContableRequest) => {
  const res = await api.post(BASE, data);
  return res.data;
};

export const UpdateCuentaApi = async (id: number, data: CuentaContableRequest) => {
  const res = await api.put(`${BASE}/${id}`, data);
  return res.data;
};

export const SearchCuentasApi = async (q: string) => {
  const res = await api.get(`${BASE}/search`, { params: { q } });
  return res.data;
};

// Una sola llamada para cargar naturalezas, tipos, niveles y cuentas padre
// exclude_id evita que la cuenta que se está editando aparezca como su propio padre
export const GetReferenciasContablesApi = async (excludeId?: number) => {
  const params = excludeId ? { exclude_id: excludeId } : {};
  const res = await api.get(`${BASE}/referencias`, { params });
  return res.data; // { naturalezas, tipos_cuenta, niveles, cuentas_padre }
};

// ── Carga masiva PUC ──────────────────────────────────────────────────────────
// Envía las filas con los nombres de columna exactos del Excel.
// El backend resuelve naturaleza, tipo, nivel y cuenta padre por nombre/código.
export const ImportCuentasApi = async (
  filas: PlanoCuentaRow[]
): Promise<ImportCuentasResponse> => {
  const res = await api.post(`${BASE}/import`, { filas });
  return res.data;
};

// ── Exportación Excel ─────────────────────────────────────────────────────────
// Obtiene las filas del plan de cuentas de la empresa.
// La conversión a .xlsx se realiza en el frontend con SheetJS (ya instalado
// en importCuentas.tsx), evitando dependencias extra en el servidor.
export const ExportCuentasApi = async (): Promise<CuentaExportRow[]> => {
  const res = await api.get(`${BASE}/export`);
  return res.data;
};