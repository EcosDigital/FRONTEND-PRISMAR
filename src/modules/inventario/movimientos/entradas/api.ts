import api from "../../../../services/axios";
import { EntradaRequest } from "./type";

export const EntradasRecentApi = async () => {
  const res = await api.get("/inventario/entradas");
  return res;
};

export const RegisterEntradaApi = async (data: EntradaRequest) => {
  const res = await api.post("/inventario/entradas", data);
  return res.data;
};

export const GetEntradaByIDApi = async (id: number) => {
  const res = await api.get(`/inventario/entradas/${id}`);
  return res.data;
};

// ─── Referencias ──────────────────────────────────────────────
export const ComprobantesEntradaApi = async () => {
  const res = await api.get("/inventario/entradas/ref/comprobantes");
  return res;
};

export const ImpuestosApi = async () => {
  const res = await api.get("/inventario/entradas/ref/impuestos");
  return res;
};

export const ExistenciaArticuloApi = async (
  idArticulo: number,
  idBodega: number,
) => {
  const res = await api.get(
    `/inventario/entradas/ref/existencia/${idArticulo}?id_bodega=${idBodega}`,
  );
  return res.data;
};

export const AnularEntradaApi = async (id: number, motivo: string) => {
  const res = await api.put(`/inventario/entradas/${id}/anular`, { motivo });
  return res.data;
};