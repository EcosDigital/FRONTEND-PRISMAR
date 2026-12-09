import api from '../../../services/axios'

//***PRODUCTS FOR SOFTWARE */

import { productRequest, productUpdate, categoryRequest, categoryUpdateRequest, ModuleRequest, ModuleUpdateRequest, FuncionRequest, SubFuncionRequest, ModuloDisponible } from "./types";

export const productsRcentsApi = async () => {
    const res = await api.get("/core/product/")
    return res
}

export const registerProductApi = async (data : productRequest) => {
    const res = await api.post("/core/product", data)
    return res.data
}

export const ByIdProductApi = async (id : number) => {
    const res = await api.get(`/core/product/${id}`)
    return res.data
}

export const updateProductApi = async (id : number, data : productUpdate) => {
    const res = await api.put(`/core/product/${id}`, data)
    return res.data
}

/***CATEGORY OF PRODUCTS */

export const categoryRecentsApi = async () => {
    const res = await api.get("/core/category")
    return res
}

export const registerCategoryApi = async (data : categoryRequest) => {
    const res = await api.post("/core/category/", data)
    return res.data
}

export const ByIdCategoryApi = async (id: number) => {
    const res = await api.get(`/core/category/${id}`)
    return res.data
}
    
export const CategoryByIdProduct = async (id: number) => {
    const res = await api.get(`/core/category/product/${id}`)
    return res.data
}

export const updateCategoryApi = async (id: number, data: categoryUpdateRequest) => {
    const res = await api.put(`/core/category/${id}`, data)
    return res.data
}

/***MODULE OF PRODUCTS */

export const modulesRecentsApi = async () => {
    const res = await api.get("/core/module")
    return res
} 

export const registerModuleApi = async (data: ModuleRequest) => {
    const res = await api.post("/core/module/", data)
    return res.data
}

export const ByIdModuleApi = async (id: number) => {
    const res = await api.get(`/core/module/${id}`)
    return res.data
}

export const updateModuleApi = async (id: number, data: ModuleUpdateRequest) => {
    const res = await api.put(`/core/module/${id}`, data)
    return res.data
}

export const moduleByIdProduct = async (id: number) => {
    const res = await api.get(`/core/module/product/${id}`)
    return res.data
}


/**FUNCIOONES DE MODULOS */ 

export const funcionRecentsApi = async () => {
    const res = await api.get(`/core/mod/funcions`)
    return res
}

export const registerFuncionApi = async (data: FuncionRequest) => {
    const res = await api.post("/core/mod/funcion/", data)
    return res.data
}

export const updateFuncionApi = async (id: number, data: FuncionRequest) => {
    const res = await api.put(`/core/mod/funcion/${id}`, data)
    return res.data
}

export const ByIdFuncionApi = async (id: number) => {
    const res = await api.get(`/core/mod/funcion/${id}`)
    return res.data
}


export const registerSubFuncionApi = async (data: SubFuncionRequest) => {
    const res = await api.post("/core/mod/funcion/sub", data)
    return res.data
}

export const SubByIdFuncion = async (id: number) => {
    const res = await api.get(`/core/mod/funcion/sub/${id}`)
    return res.data
}

export const DeleteSubFuncionApi = async (id: number) => {
    const res = await api.delete(`/core/funcion/${id}`)
    return res.data
}

/**MODULOS DISPONIBLES PARA INSTALAR EN EL TENANT ACTUAL */

export const modulosDisponiblesApi = async (): Promise<ModuloDisponible[]> => {
    const res = await api.get("/core/modulos/disponibles")
    return res.data.data
}

export const instalarModuloApi = async (codigo: string) => {
    const res = await api.post(`/core/modulos/${codigo}/instalar`)
    return res.data
}
