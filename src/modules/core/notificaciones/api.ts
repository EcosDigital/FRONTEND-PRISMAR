import api from "../../../services/axios";
import {
    BajaDispositivoRequest,
    CatalogoItem,
    DestinatariosEvento,
    DispositivoPushRequest,
    ModuloEventos,
    NotificacionRequest,
    NotificacionesUsuarioResponse,
    UsuarioDestinoDetalle,
} from "./types";

export const TiposNotificacionApi = async () => {
    const res = await api.get<CatalogoItem[]>("/core/notificaciones/tipos")
    return res
}

export const OrigenesDestinatarioApi = async () => {
    const res = await api.get<CatalogoItem[]>("/core/notificaciones/origenes")
    return res
}

export const RegisterDispositivoPushApi = async (data: DispositivoPushRequest) => {
    const res = await api.post("/core/notificaciones/dispositivos", data)
    return res
}

export const BajaDispositivoPushApi = async (data: BajaDispositivoRequest) => {
    const res = await api.put("/core/notificaciones/dispositivos/baja", data)
    return res
}

export const RegisterNotificacionApi = async (data: NotificacionRequest) => {
    const res = await api.post("/core/notificaciones/", data)
    return res
}

export const NotificacionesUsuarioApi = async () => {
    const res = await api.get<NotificacionesUsuarioResponse>("/core/notificaciones/mias")
    return res
}

export const MarcarLeidaApi = async (id: number) => {
    const res = await api.put(`/core/notificaciones/${id}/leido`)
    return res
}

export const MarcarLeidasTodasApi = async () => {
    const res = await api.put("/core/notificaciones/leer-todas")
    return res
}

export const UsuariosDestinoApi = async () => {
    const res = await api.get<CatalogoItem[]>("/core/notificaciones/destinos/usuarios")
    return res
}

export const RolesDestinoApi = async () => {
    const res = await api.get<CatalogoItem[]>("/core/notificaciones/destinos/roles")
    return res
}

export const UsuariosDestinoDetalleApi = async () => {
    const res = await api.get<UsuarioDestinoDetalle[]>("/core/notificaciones/destinos/usuarios-detalle")
    return res
}

export const EventosNotificacionApi = async () => {
    const res = await api.get<ModuloEventos[]>("/core/notificaciones/eventos")
    return res
}

export const DestinatariosEventoApi = async (codigo: string) => {
    const res = await api.get<DestinatariosEvento>(`/core/notificaciones/eventos/${codigo}/destinatarios`)
    return res
}

export const SaveDestinatariosEventoApi = async (codigo: string, data: DestinatariosEvento) => {
    const res = await api.put(`/core/notificaciones/eventos/${codigo}/destinatarios`, data)
    return res
}
