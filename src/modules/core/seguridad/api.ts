import api from "../../../services/axios";
import apiProv from "../../../services/prov";

import { RolConfigRequest, RolRequest, UserRequest, UserUpdateRequest } from "./types";

export const RolesRecentsApi = async () => {
    const res = await api.get("/core/roles/")
    return res
}

export const RegisterRolesApi = async (data: RolRequest) => {
    const res = await api.post("/core/roles/", data)
    return res
}

export const UpdateRolesApi = async (id: number, data: RolRequest) => {
    const res = await api.post(`/core/roles/${id}`, data)
    return res
}

//usuarios

export const UsuariosRecentsApi = async () => {
    const res = await api.get(`/core/users/`)
    return res
}

export const RegisterUserApi = async (data: UserRequest) => {
    const res = await api.post(`/core/users/`, data)
    return res
}

export const UserByIdApi = async (id: number) => {
    const res = await api.get(`/core/users/${id}`)
    return res
}

export const  UpdateUserApi = async (id: number, data: UserUpdateRequest) => {
    const res = await api.put(`/core/users/${id}`, data)
    return res
}

//**ADD */

export const GetModuleLicenceApi = async (codigo: String) => {
    const res = await apiProv.get(`/core/licence/modules/${codigo}`)
    return res
}

export const GetFuncionesByModuloApi = async (codigo: string, id_modulo: number) => {    
    const res = await apiProv.get(`/core/licence/${codigo}/modules/${id_modulo}/functions`)
    return res
}

export const GetSubByFuncionApi = async (codigo: string, id_funcion: number) => {
    const res = await apiProv.get(`/core/licence/${codigo}/modules/functions/${id_funcion}/subfunctions`)
    return res
}

export const RegisterConfigRolApi = async (data: RolConfigRequest) => {
    const res = await api.post("/core/roles/config", data)
    return res
}