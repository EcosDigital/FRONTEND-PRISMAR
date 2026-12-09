import api from "@/services/axios";
import {
  ScrapingJobRequest,
  LeadFilterParams,
  LeadExportParams,
} from "./types";

// ─── Jobs ─────────────────────────────────────────────────────────────────────

export const RunScrapingJobApi = async (data: ScrapingJobRequest) => {
  const res = await api.post("/internal/prospeccion/run", data);
  return res.data;
};

export const GetJobsApi = async () => {
  const res = await api.get("/internal/prospeccion/jobs");
  return res;
};

// ─── Leads ────────────────────────────────────────────────────────────────────

export const GetLeadsApi = async (params: LeadFilterParams) => {
  const res = await api.get("/internal/prospeccion/leads", { params });
  return res;
};

// ─── Exportación ──────────────────────────────────────────────────────────────

export const ExportLeadsApi = async (params: LeadExportParams): Promise<void> => {
  const res = await api.get("/internal/prospeccion/export", {
    params,
    responseType: "blob",
  });

  const blob    = new Blob([res.data], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url     = URL.createObjectURL(blob);
  const anchor  = document.createElement("a");
  const fecha   = new Date().toISOString().slice(0, 10);
  anchor.href      = url;
  anchor.download  = `leads_${fecha}.xlsx`;
  anchor.click();
  URL.revokeObjectURL(url);
};

// ─── Batch ────────────────────────────────────────────────────────────────────

export interface BatchJobRequest {
  keywords?: string[];
  ciudades?: string[];
  limite?:   number;
}

export const RunBatchJobApi = async (data: BatchJobRequest = {}) => {
  const res = await api.post("/internal/prospeccion/run-batch", data);
  return res.data;
};