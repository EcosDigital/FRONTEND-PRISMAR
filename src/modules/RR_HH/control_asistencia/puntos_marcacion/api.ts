import api from "../../../../services/axios";
import { PuntoMarcacionRequest } from "./type";

export const PuntosMarcacionRecentsApi = async () => {
  const res = await api.get("/RRHH/puntos-marcacion");
  return res;
};

export const RegisterPuntoMarcacionApi = async (data: PuntoMarcacionRequest) => {
  const res = await api.post("/RRHH/puntos-marcacion", data);
  return res.data;
};

export const UpdatePuntoMarcacionApi = async (id: number, data: PuntoMarcacionRequest) => {
  const res = await api.put(`/RRHH/puntos-marcacion/${id}`, data);
  return res.data;
};

export const GetPuntoMarcacionByIDApi = async (id: number) => {
  const res = await api.get(`/RRHH/puntos-marcacion/${id}`);
  return res.data;
};

export const CambioEstadoPuntoMarcacionApi = async (id: number, activo: boolean) => {
  const res = await api.patch(`/RRHH/puntos-marcacion/${id}/estado`, { activo });
  return res.data;
};

export const TiposPuntoMarcacionApi = async () => {
  const res = await api.get("/RRHH/puntos-marcacion/ref/tipos");
  return res;
};