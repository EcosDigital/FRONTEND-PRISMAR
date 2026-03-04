import api from "../../../services/axios";
import { TenantRequest } from "./types";

export const getModulesApi = async () => {
    const res = await api.get("/core/onboarding/modules")
    return res
}

export const registerTnant = async (data : TenantRequest) => {
    const res = await api.post("/core/onboarding/tenant", data)
    return res.data
}