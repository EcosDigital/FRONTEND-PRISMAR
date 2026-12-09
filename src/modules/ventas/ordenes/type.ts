export interface OrdenDetalleRequest {
  id_articulo_origen: number;
  codigo?: string;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  observacion?: string;
}

// id_mesa es nulo cuando no hay mesa física disponible (mesa "ficticia");
// identificador_mesa siempre se llena — con el código/nombre real o con lo
// que el mesero escriba.
export interface OrdenRequest {
  id_mesa: number | null;
  identificador_mesa: string;
  observaciones?: string;
  detalle: OrdenDetalleRequest[];
}

export interface OrdenListItem {
  id: number;
  identificador_mesa: string;
  estado_codigo: string;
  estado_nombre: string;
  valor_total: number;
  created_at: string;
}

export interface OrdenDetalleItem {
  id: number;
  codigo: string | null;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  observacion: string | null;
}

export interface OrdenDetalle {
  id: number;
  identificador_mesa: string;
  estado_codigo: string;
  estado_nombre: string;
  estado_es_final: boolean;
  valor_subtotal: number;
  valor_total: number;
  observaciones: string | null;
  motivo_rechazo: string | null;
  created_at: string;
  updated_at: string | null;
  detalle: OrdenDetalleItem[];
}

export interface CambiarEstadoOrdenRequest {
  codigo_estado: string;
  motivo_rechazo?: string;
}

// Estados de ventas.ref_estado_orden — flujo corto propio de mesa, sin
// pasos de envío (no hay domicilio que recorrer).
export const ESTADOS_ORDEN: { codigo: string; nombre: string; esFinal: boolean }[] = [
  { codigo: "001", nombre: "Solicitado", esFinal: false },
  { codigo: "002", nombre: "En preparación", esFinal: false },
  { codigo: "003", nombre: "Listo para servir", esFinal: false },
  { codigo: "004", nombre: "Entregado", esFinal: true },
  { codigo: "005", nombre: "Cancelado", esFinal: true },
];

// códigos de ventas.ref_estado_orden que usa el panel de entrega del mesero
export const CODIGO_LISTO_PARA_SERVIR = "003";
export const CODIGO_ENTREGADO = "004";

export const getSiguienteEstadoOrden = (codigoActual: string) => {
  const idx = ESTADOS_ORDEN.findIndex((e) => e.codigo === codigoActual);
  if (idx === -1 || ESTADOS_ORDEN[idx].esFinal) return null;
  return ESTADOS_ORDEN[idx + 1] ?? null;
};
