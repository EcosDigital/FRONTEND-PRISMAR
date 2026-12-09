import api from "../../../services/axios";
import { CambiarEstadoOrdenRequest, OrdenRequest } from "./type";

export const OrdenesRecentsApi = async () => {
  const res = await api.get("/ventas/ordenes");
  return res;
};

export const OrdenesPorEstadoApi = async (codigoEstado: string) => {
  const res = await api.get("/ventas/ordenes", { params: { estado: codigoEstado } });
  return res;
};

export const GetOrdenByIDApi = async (id: number) => {
  const res = await api.get(`/ventas/ordenes/${id}`);
  return res.data;
};

export const RegisterOrdenApi = async (data: OrdenRequest) => {
  const res = await api.post("/ventas/ordenes", data);
  return res.data;
};

export const UpdateEstadoOrdenApi = async (id: number, data: CambiarEstadoOrdenRequest) => {
  const res = await api.put(`/ventas/ordenes/${id}/estado`, data);
  return res.data;
};
