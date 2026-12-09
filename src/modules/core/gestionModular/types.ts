/**PRODUCTS */


export interface productRequest {
    codigo: string,
    nombre: string,
    descripcion: string,
    logo: string,
    verssion: string,
    is_active: boolean
}

export interface productUpdate {
    nombre: string,
    descripcion: string,
    logo: string,
    verssion: string,
    is_active: boolean
}

/**CATEGORY */

export interface categoryRequest {
    id_producto: number,
    codigo: string,
    nombre: string,
    descripcion: string,
    is_active: boolean
}

export interface categoryUpdateRequest {
    id_producto: number,
    nombre: string,
    descripcion: string,
    is_active: boolean
}

/**MODULOS DISPONIBLES PARA INSTALAR EN EL TENANT ACTUAL */

export interface ModuloDisponible {
    id: number,
    codigo: string,
    nombre: string,
    descripcion: string,
    producto: string,
    categoria: string,
    icono: string,
    color: string,
    bg_color: string,
    border_color: string,
}

/**MODULES */

export interface ModuleRequest {
    codigo: string,
    id_producto: number,
    id_category: number,
    nombre: string,
    orden_lista: number,
    id_estado: number,
    color: string,
    bg_color: string,
    border_color: string,
    icono: string,
    descripcion: string,
    es_interno: boolean,
    is_active: boolean,
}

export interface ModuleUpdateRequest {
    id_producto: number,
    id_category: number,
    nombre: string,
    orden_lista: number,
    id_estado: number,
    color: string,
    bg_color: string,
    border_color: string,
    icono: string,
    descripcion: string,
    es_interno: boolean,
    is_active: boolean,
}

export interface FuncionRequest {
    id_producto: number,
    id_modulo: number,
    nombre: string,
    orden_lista: number,
    ruta_acceso: string,
    is_active: boolean
}

export interface SubFuncionRequest {
    id_funcion: number,
    nombre: string,
    ruta_acceso: string,
}