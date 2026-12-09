export interface ComprobanteRequest {
    id_modulo: number,
    id_tipo_operacion: number,
    nombre: string,
    prefijo: string,
    consecutivo_nicio: number,
    consecutivo_final: number,
    permite_anular: boolean,
    fecha_inicio: Date,
    fecha_final: Date,
    token: string,
    resolucion: string,
    isActive: boolean
}