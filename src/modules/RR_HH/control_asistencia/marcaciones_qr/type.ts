export interface MarcacionRequest {
  token: string;
  latitud: number;
  longitud: number;
  precision: number;
}

export interface MarcacionResponse {
  id: number;
  id_empleado: number;
  id_punto_marcacion: number;
  fecha_hora: string;
  tipo_evento: string;
  mensaje: string;
}