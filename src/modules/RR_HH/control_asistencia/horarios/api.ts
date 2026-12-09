import api from "@/services/axios";

import {
  AsignacionHorarioRequest,
  CambioEstadoHorarioRequest,
  HorarioRequest,
} from "./types";

// ─── Horarios ─────────────────────────────────────────────────────────────────

export const HorariosRecentsApi = async () => {
  const res = await api.get("/RRHH/horarios");
  return res;
};

export const RegisterHorarioApi = async (data: HorarioRequest) => {
  const res = await api.post("/RRHH/horarios", data);
  return res.data;
};

export const GetHorarioByIDApi = async (id: number) => {
  const res = await api.get(`/RRHH/horarios/${id}`);
  return res.data;
};

export const ChangeEstadoHorarioApi = async (
  id: number,
  data: CambioEstadoHorarioRequest,
) => {
  const res = await api.patch(`/RRHH/horarios/${id}/estado`, data);
  return res.data;
};

export const UpdateHorarioApi = async (id: number, data: { nombre: string; descripcion?: string; minutos_tolerancia: number }) => {
  const res = await api.put(`/RRHH/horarios/${id}`, data);
  return res.data;
};

// ─── Asignación ───────────────────────────────────────────────────────────────

export const GetAsignacionesHorarioApi = async (idHorario: number) => {
  const res = await api.get(`/RRHH/horarios/${idHorario}/asignaciones`);
  return res;
};

export const DeleteAsignacionApi = async (idAsignacion: number) => {
  const res = await api.delete(`/RRHH/horarios/asignaciones/${idAsignacion}`);
  return res.data;
};

export const AsignarHorarioApi = async (data: AsignacionHorarioRequest) => {
  const res = await api.post("/RRHH/horarios/asignar", data);
  return res.data;
};