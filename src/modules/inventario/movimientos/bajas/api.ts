import api from "../../../../services/axios";
import { BajaRequest } from "./type";

export const BajasRecentApi = async () => {
  const res = await api.get("/inventario/bajas");
  return res;
};

export const RegisterBajaApi = async (data: BajaRequest) => {
  const res = await api.post("/inventario/bajas", data);
  return res.data;
};

export const GetBajaByIDApi = async (id: number) => {
  const res = await api.get(`/inventario/bajas/${id}`);
  return res.data;
};

export const AnularBajaApi = async (id: number, motivo: string) => {
  const res = await api.put(`/inventario/bajas/${id}/anular`, { motivo });
  return res.data;
};

// ─── Referencias ──────────────────────────────────────────────
export const SubtiposBajaApi = async () => {
  const res = await api.get("/inventario/bajas/ref/subtipos");
  return res;
};

export const ComprobantesBasjaApi = async () => {
  const res = await api.get("/inventario/bajas/ref/comprobantes");
  return res;
};

export const BodegasApi = async () => {
  const res = await api.get("/inventario/traslados/ref/bodegas");
  return res;
};

export const LotesArticuloBodegaBajaApi = async (
  idArticulo: number,
  idBodega:   number,
) => {
  const res = await api.get(
    `/inventario/bajas/ref/lotes/${idArticulo}?id_bodega=${idBodega}`,
  );
  return res.data;
};