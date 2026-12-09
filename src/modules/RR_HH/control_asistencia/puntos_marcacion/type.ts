export interface PuntoMarcacionRequest {
  id_tipo_punto: number;
  nombre: string;
  descripcion: string;
  latitud: number;
  longitud: number;
  radio_metros: number;
  activo: boolean;
}

export interface PuntoMarcacionResponse {
  id: number;
  sede: string;
  tipo_punto: string;
  nombre: string;
  latitud: number;
  longitud: number;
  radio_metros: number;
  activo: boolean;
  fecha_creacion: string;
}

export interface PuntoMarcacionResponseFull {
  id: number;
  id_sede: number;
  id_tipo_punto: number;
  nombre: string;
  descripcion: string;
  token_qr: string;
  latitud: number;
  longitud: number;
  radio_metros: number;
  activo: boolean;
  fecha_creacion: string;
}

export interface RefTipoPuntoMarcacion {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
}