export interface EmpresaRequest {
    id_tipo_empresa: number,
    nit: string,
    dv: string,
    razon_social: string,
    descripcion: string,
    direccion: string,
    id_pais: number,
    id_departamento: number,
    id_ciudad: number,
    id_zona: number,
    telefono: string,
    telefono_2: string,
    email: string,
    fax: string,
    pagina_web: string,
    logo_url: string,
    usa_sedes: boolean,
    numero_sedes:  number,
    id_naturaleza: number,
    id_actividad_economica: number,
    id_tipo_contribuyente: number,
    id_regimen_tributario: number,
    id_tipo_doc_representante: number,
    numero_documento: string,
    representante_legal: string,
    is_active: boolean,
    ia_endpoint?: string,
    ia_token?: string
}

export interface SedeRequest {
    id_empresa: number,
    nombre: string,
    codigo: string,
    id_tipo_Sede: number,
    direccion: string,
    id_pais: number,
    id_departamento: number,
    id_ciudad: number,
    id_zona: number,
    telefono: string,
    telefono_2: string,
    email: string,
    fax: string,
    pagina_web: string,
    responsable: string,
    cargo_responsable: string,
    geolocalizacion_lat?: number,
    geolocalizacion_lon?: number,
    estado: boolean
}

export interface SedeResponseFull extends SedeRequest {
    id: number,
    imagen_url?: string,
}

// ─── Horario de atención por sede ────────────────────────────────────────

export interface SedeHorarioRequest {
    abierto: boolean,
    hora_apertura?: string | null,
    hora_cierre?: string | null,
}

export interface SedeHorarioResponse {
    id: number,
    dia_semana: number,
    abierto: boolean,
    hora_apertura?: string | null,
    hora_cierre?: string | null,
}