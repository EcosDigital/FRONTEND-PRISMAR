import api from "@/services/axios";
import { HistorialAsistenciaRequest, HistorialAsistenciaResponse } from "./types";

// GET /control-asistencia/kardex?id_tercero=&fecha_inicio=&fecha_fin=
export const GetKardexAsistenciaApi = async (
  params: HistorialAsistenciaRequest,
): Promise<HistorialAsistenciaResponse> => {
  const res = await api.get("/RRHH/historial-asistencia", { params });
  return res.data;
};

export type { HistorialAsistenciaRequest, HistorialAsistenciaResponse };