import api from "../../../services/axios";

export interface EnlaceSugerido {
  label: string;
  path: string;
}

interface ChatResponse {
  respuesta: string;
  enlace?: EnlaceSugerido;
}

export const AskCopilotApi = async (pregunta: string): Promise<ChatResponse> => {
  const res = await api.post<ChatResponse>("/core/ia/chat", { pregunta });
  return res.data;
};
