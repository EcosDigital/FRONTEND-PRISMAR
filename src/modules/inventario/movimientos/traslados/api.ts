import api from "../../../../services/axios";
import { TrasladoRequest } from "./types";

export const TrasladosRecentApi = async () => {
  const res = await api.get("/inventario/traslados");
  return res;
};

export const RegisterTrasladoApi = async (data: TrasladoRequest) => {
  const res = await api.post("/inventario/traslados", data);
  return res.data;
};

export const GetTrasladoByIDApi = async (id: number) => {
  const res = await api.get(`/inventario/traslados/${id}`);
  return res.data;
};

export const AnularTrasladoApi = async (id: number, motivo: string) => {
  const res = await api.put(`/inventario/traslados/${id}/anular`, { motivo });
  return res.data;
};

// ─── Referencias ──────────────────────────────────────────────
export const BodegasTrasladoApi = async () => {
  const res = await api.get("/inventario/traslados/ref/bodegas");
  return res;
};

export const ComprobantesTrasladorApi = async () => {
  const res = await api.get("/inventario/traslados/ref/comprobantes");
  return res;
};

export const LotesArticuloBodegaApi = async (
  idArticulo: number,
  idBodega: number,
) => {
  const res = await api.get(
    `/inventario/traslados/ref/lotes/${idArticulo}?id_bodega=${idBodega}`,
  );
  return res.data;
};