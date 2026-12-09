import api from "../../../services/axios";
import { ComprobanteRequest } from "./type";

export const ComprobantesRecentsApi = async () => {
    const res = await api.get("/core/comprobantes")
    return res
}

export const RegisterComprobanteApi = async (data: ComprobanteRequest) => {
    const res = await api.post("/core/comprobantes", data)
    return res.data
}

export const UpdateComprobanteApi = async ( id: number, data: ComprobanteRequest) => {
    const res = await api.put(`/core/comprobantes/${id}`, data)
    return res
}

export const GetComprobantesByIDApi = async (id : number) => {
    const res = await api.get(`/core/comprobantes/${id}`)
    return res.data
}