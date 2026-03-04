import api from "../../../services/axios";

export const ModuleAllUserApi = async () => {
    const res = await api.get("/core/modules/rol")
    return res
}

export const FuncionModuleUserApi = async (id: number) => {
    const res = await api.get(`core/mod/funcions/${id}`)
    return res
}