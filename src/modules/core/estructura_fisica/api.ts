import api from "../../../services/axios";
import { CambiarEstadoMesaRequest, MesaRequest } from "./types";

export const MesasRecentsApi = async () => {
    const res = await api.get("/core/mesas/")
    return res
}

export const MesasActivasApi = async () => {
    const res = await api.get("/core/mesas/activas")
    return res
}

export const MesaByIdApi = async (id: number) => {
    const res = await api.get(`/core/mesas/${id}`)
    return res
}

export const RegisterMesaApi = async (data: MesaRequest) => {
    const res = await api.post("/core/mesas/", data)
    return res
}

export const UpdateMesaApi = async (id: number, data: MesaRequest) => {
    const res = await api.put(`/core/mesas/${id}`, data)
    return res
}

export const CambiarEstadoMesaApi = async (id: number, data: CambiarEstadoMesaRequest) => {
    const res = await api.put(`/core/mesas/${id}/estado`, data)
    return res.data
}
