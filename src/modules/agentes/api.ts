import api from "../../services/axios";
import type { Agente, AgenteRequest, ChatResponse, Modulo } from "./types";

const BASE = "/agentes/configuracion";

export const ListAgentesApi = async (): Promise<Agente[]> => {
  const res = await api.get(`${BASE}/`);
  return res.data;
};

export const ListModulosApi = async (): Promise<Modulo[]> => {
  const res = await api.get(`${BASE}/modulos`);
  return res.data;
};

export const CreateAgenteApi = async (data: AgenteRequest) => {
  const res = await api.post(`${BASE}/`, data);
  return res.data;
};

export const UpdateAgenteApi = async (id: number, data: AgenteRequest) => {
  const res = await api.put(`${BASE}/${id}`, data);
  return res.data;
};

export const EnviarMensajeApi = async (id_agente: number, mensaje: string, id_sesion: string): Promise<ChatResponse> => {
  const res = await api.post(`/agentes/chat/`, { id_agente, mensaje, id_sesion });
  return res.data;
};

export interface ConectarWhatsAppRequest {
  codigo: string;
  id_telefono_meta: string;
  id_cuenta_meta: string;
  coexistencia: boolean;
}

export const ConectarWhatsAppApi = async (
  id: number,
  data: ConectarWhatsAppRequest
): Promise<{ telefono: string }> => {
  const res = await api.post(`${BASE}/${id}/whatsapp`, data);
  return res.data;
};
