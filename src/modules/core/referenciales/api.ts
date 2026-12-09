import api from '../../../services/axios'

export const EstadoModuleApi = async () => {
    const res = await api.get("/core/ref/EstadoModulo")
    return res
}

export const ActividadesEconomicasApi = async () => {
    const res = await api.get("/core/ref/ActividadesEconomic")
    return res
}

export const AmbitoApi = async () => {
    const res = await api.get("/core/ref/Ambitos")
    return res
}


export const CentralizacionApi = async () => {
    const res = await api.get("/core/ref/Centralizacion")
    return res
}

export const ClaseTerceroAPi = async () => {
    const res = await api.get("/core/ref/ClaseTerceros")
    return res
}

export const DepartamentosApi = async () => {
    const res = await api.get("/core/ref/Departamentos")
    return res
}

export const GenerosApi = async () => {
    const res = await api.get("/core/ref/Generos")
    return res
}

export const MunicipiosApi = async (id_dep: number) => {
    const res = await api.get(`/core/ref/Municipios/${id_dep}`)
    return res
}

export const RegimenDianAPi = async () => {
    const res = await api.get(`/core/ref/RegimenDian`)
    return res
}

export const RegimenIvaAPi = async () => {
    const res = await api.get(`/core/ref/RegimenIva`)
    return res
}

export const ResponsabilidadesApi = async () => {
    const res = await api.get(`/core/ref/ResponsabilidadDian`)
    return res
}

export const TipoContribuyenteAPi = async () => {
    const res = await api.get(`/core/ref/TipoContribuyente`)
    return res
}

export const TipoDocumentApi = async () => {
    const res = await api.get(`/core/ref/TipoDocument`)
    return res
}

export const TipoPersonaApi = async () => {
    const res = await api.get(`/core/ref/TipoPersona`)
    return res
}

export const ZonasRuralesApi = async () => {
    const res = await api.get(`/core/ref/ZonasResidenciales`)
    return res
}

export const TipoEmpresaApi = async () => {
    const res = await api.get("/core/ref/TipoEmpresa")
    return res
}

export const PaisesApi = async () => {
    const res = await api.get("/core/ref/Paises")
    return res
}

export const NaturalezaEmpresaApi = async () => {
    const res = await api.get("/core/ref/NatEmpresa")
    return res
}

export const TipoSedeApi = async () => {
    const res = await api.get("/core/ref/TipoSedes")
    return res
}

export const TipoRolesApi = async () => {
    const res = await api.get("/core/ref/TipoRoles")
    return res
}

export const EstadoMesaApi = async () => {
    const res = await api.get("/core/ref/EstadoMesa")
    return res
}

export const ModuleComprobantesApi = async () => {
    const res = await api.get("/core/ref/comprobantes/modulos")
    return res
}

export const TipoOperacionComprobanteApi = async (id: number) => {
    const res = await api.get(`/core/ref/comprobantes/operaciones/${id}`)
    return res
}

//===== INVENTARIO ======//

export const TipoBodegaApi = async () => {
    const res = await api.get(`/core/ref/inventario/tipo-bodega/`)
    return res
}

// ==== CENTROS DE COSTO ======== //
export const AreaCostoApi = async () => {
    const res = await api.get(`/core/ref/contabilidad/costos/area`)
    return res
}

export const UnidadFuncionalApi = async () => {
    const res = await api.get(`/core/ref/contabilidad/costos/unidad-funcional`)
    return res
}