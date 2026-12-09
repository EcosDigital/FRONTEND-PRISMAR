import api from "../../../services/axios";
import { CostosRequest } from "./type";

export const CentrosCostoRecentsApi = async () => {
  const res = await api.get("/contabilidad/costos");
  return res;
};

export const RegisterCentroCostoApi = async (data: CostosRequest) => {
  const res = await api.post("/contabilidad/costos", data);
  return res.data;
};

export const UpdateCentroCostoApi = async (id: number, data: CostosRequest) => {
  const res = await api.put(`/contabilidad/costos/${id}`, data);
  return res.data;
};

export const GetCentroCostoByIDApi = async (id: number) => {
  const res = await api.get(`/contabilidad/costos/${id}`);
  return res.data;
};