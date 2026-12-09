export interface RolRequest {
    nombre: string,
    id_tipo: number,
    intentos_login: number,
    is_multisession: boolean,
    is_externo: boolean,
}

export interface UserRequest {
    email: string,
    password: string,
    id_tercero: number,
    id_rol: number,
    image_profile: string,
    activo: boolean,
}

export interface UserUpdateRequest {
    id_tercero: number,
    id_rol: number,
    image_profile: string,
    activo: boolean,
}

export interface Item {
  id?: number
  title?: string
  icon?: string | null
  path?: string
  bg_color?: string,
  br_color?: string,
  children?: Item[]
}

export interface RolConfigRequest {
    id_rol: number,
    sedes: number[]
    json: Item[]
}

export interface UpdateConfigRolRequest {
    json: Item[]
}

export interface ConfigRolResponse {
    id: number
    id_rol: number
    id_empresa: number
    id_sede: number
    json_modules: Item[]
    /** true si ya existe un registro en BD, false si hay que crear */
    exists: boolean
}