// catálogo simple: tipos de notificación y orígenes de destino
export interface CatalogoItem {
    id: number,
    nombre: string,
}

// Body del POST /core/notificaciones/dispositivos
export interface DispositivoPushRequest {
    token: string,
    navegador?: string,
}

// Body del PUT /core/notificaciones/dispositivos/baja
export interface BajaDispositivoRequest {
    token: string,
}

// Body del POST /core/notificaciones. id_origen indica hacia dónde va
// (usuario, rol o módulo, según el catálogo de orígenes) e id_destino es el
// id de esa persona, rol o módulo.
export interface NotificacionRequest {
    titulo: string,
    mensaje: string,
    id_tipo_notificacion: number,
    id_origen: number,
    id_destino: number,
    id_modulo_ref?: number,
}

// Fila del historial de la campanita
export interface NotificacionUsuario {
    id: number,
    titulo: string,
    mensaje: string,
    tipo: string,
    modulo: string,
    origen: string,
    leido: boolean,
    created_at: string,
}

// Respuesta del GET /core/notificaciones/mias
export interface NotificacionesUsuarioResponse {
    no_leidas: number,
    data: NotificacionUsuario[],
}

// Evento que dispara una notificación automática
export interface EventoNotificacion {
    codigo: string,
    nombre: string,
    descripcion: string,
    tipo: string,
}

// Respuesta del GET /core/notificaciones/eventos: cada módulo es una pestaña
// de Parámetros generales
export interface ModuloEventos {
    id_modulo: number,
    codigo: string,
    nombre: string,
    eventos: EventoNotificacion[],
}

// GET y PUT /core/notificaciones/eventos/:codigo/destinatarios. el PUT
// reemplaza la lista completa de la sede
export interface DestinatariosEvento {
    usuarios: number[],
    roles: number[],
}

// Usuario del selector de Parámetros generales: el correo y el rol van
// aparte para poder filtrar por rol y mostrarlos en la tabla
export interface UsuarioDestinoDetalle {
    id: number,
    nombre: string,
    email: string,
    id_rol: number,
    rol: string,
}
