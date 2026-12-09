/**
 * api.ts
 * Funciones de API para el módulo de conexiones al Reporting Server.
 *
 * - CRUD de conexiones → Prisma via `api`
 * - Activación         → Prisma via `api` + reconfigura reportApi en el cliente
 * - Peticiones reales  → Reporting Server via `reportApi`
 */

import api from "../../services/axios";
import { configureReportingClient, getTenantFromHost } from "../../services/report";

// ── Interfaces ────────────────────────────────────────────────────────────────

export interface ReportServerConnectionRequest {
  name:     string;
  base_url: string;
  api_key:  string;
}

export interface ReportServerConnectionResponse {
  id:         number;
  name:       string;
  base_url:   string;
  is_active:  boolean;
  created_at: string;
}

export interface ReportServerConnectionResponseFull {
  id:         number;
  name:       string;
  base_url:   string;
  api_key:    string;
  is_active:  boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

// ── CRUD → Prisma ─────────────────────────────────────────────────────────────

export const GetReportServerConnectionsApi = async (): Promise<ReportServerConnectionResponse[]> => {
  const res = await api.get("/report/connections");
  return res.data;
};

export const GetReportServerConnectionByIDApi = async (id: number): Promise<ReportServerConnectionResponseFull> => {
  const res = await api.get(`/report/connections/${id}`);
  return res.data;
};

export const CreateReportServerConnectionApi = async (
  data: ReportServerConnectionRequest
): Promise<{ message: string; id: number }> => {
  const res = await api.post("/report/connections", data);
  return res.data;
};

export const UpdateReportServerConnectionApi = async (
  id: number,
  data: ReportServerConnectionRequest
): Promise<{ message: string; id: number }> => {
  const res = await api.put(`/report/connections/${id}`, data);
  return res.data;
};

export const DeleteReportServerConnectionApi = async (
  id: number
): Promise<{ message: string; id: number }> => {
  const res = await api.delete(`/report/connections/${id}`);
  return res.data;
};

/**
 * Activa una conexión:
 *  1. Persiste la activación en Prisma (PATCH → api).
 *  2. Reconfigura reportApi con los datos del registro para que las
 *     peticiones futuras vayan al Reporting Server correcto.
 *
 * El Reporting Server no maneja rutas de activación — solo recibe
 * peticiones con ApiKey + X-Tenant válidos.
 */
export const ActivateReportServerConnectionApi = async (
  id: number,
  connectionData: Pick<ReportServerConnectionResponseFull, "base_url" | "api_key">
): Promise<{ message: string; id: number }> => {
  // 1. Persiste en Prisma
  const res = await api.patch(`/report/connections/${id}/activate`);

  // 2. Apunta reportApi al Reporting Server del registro activado
  configureReportingClient({
    baseURL: connectionData.base_url,
    apiKey:  connectionData.api_key,
    tenant:  getTenantFromHost() ?? "default",
  });

  return res.data;
};

// ── Peticiones al Reporting Server ────────────────────────────────────────────
// Todas las rutas del servidor de informes usan `reportApi`, nunca `api`.
// Las rutas disponibles están definidas en router.go:
//
// export const GetReportMetadataApi = async () => {
//   const res = await reportApi.get("/reports/metadata");
//   return res.data;
// };
//
// export const GetFoldersApi = async () => {
//   const res = await reportApi.get("/folders");
//   return res.data;
// };