import api from "../../../services/axios";
import { BodegaRequest } from "./type";

export const BodegasRecentsApi = async () => {
  const res = await api.get("/inventario/bodegas");
  return res;
};

export const RegisterBodegaApi = async (data: BodegaRequest) => {
  const res = await api.post("/inventario/bodegas", data);
  return res.data;
};

export const UpdateBodegaApi = async (id: number, data: BodegaRequest) => {
  const res = await api.put(`/inventario/bodegas/${id}`, data);
  return res.data;
};

export const GetBodegaByIDApi = async (id: number) => {
  const res = await api.get(`/inventario/bodegas/${id}`);
  return res.data;
};