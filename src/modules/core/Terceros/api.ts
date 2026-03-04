import api from '../../../services/axios'
import { TerceroRequest } from './types';

export const TercerosRecentsApi = async () => {
    const res = await api.get("/core/third-parties/");
    return res
}

export const registerTerceroApi = async (data : TerceroRequest) => {
    const res = await api.post("/core/third-parties", data)
    return res.data
}

export const TerceroByIDApi = async (id: number) => {
    const res = await api.get(`/core/third-parties/${id}`)
    return res.data
}

export const UpdateTerceroApi = async (id: number, data : TerceroRequest) => {
    const res = await api.put(`/core/third-parties/${id}`, data)
    return res
}