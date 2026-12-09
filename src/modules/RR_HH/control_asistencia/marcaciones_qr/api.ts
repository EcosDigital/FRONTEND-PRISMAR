import api from "../../../../services/axios";
import { MarcacionRequest } from "./type";

export const RegistrarMarcacionApi = async (data: MarcacionRequest) => {
  const res = await api.post("/RRHH/puntos-marcacion/marcar", data);
  return res.data;
};