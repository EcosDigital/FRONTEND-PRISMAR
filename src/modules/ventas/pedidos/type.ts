export interface PedidoListItem {
  id: number;
  id_referencia_millave: string | null;
  estado_codigo: string;
  estado_nombre: string;
  cliente_nombre: string;
  valor_total: number;
  created_at: string;
}

export interface PedidoDetalleItem {
  id: number;
  codigo: string | null;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  observacion: string | null;
}

export interface PedidoEntrega {
  cliente_nombre: string;
  cliente_telefono: string;
  tipo_documento: string;
  cliente_documento: string;
  direccion_entrega: string;
  geolocalizacion_lat: number | null;
  geolocalizacion_lon: number | null;
  referencia: string | null;
}

export interface PedidoDetalle {
  id: number;
  id_referencia_millave: string | null;
  estado_codigo: string;
  estado_nombre: string;
  estado_es_final: boolean;
  valor_subtotal: number;
  valor_domicilio: number;
  valor_total: number;
  observaciones: string | null;
  motivo_rechazo: string | null;
  created_at: string;
  updated_at: string | null;
  detalle: PedidoDetalleItem[];
  entrega: PedidoEntrega;
}

export interface CambiarEstadoRequest {
  codigo_estado: string;
  motivo_rechazo?: string;
}

// Estados de integraciones.ref_estado_pedido — referencia fija, no cambia
// desde el frontend, así que se hardcodea igual que otros catálogos chicos.
export const ESTADOS_PEDIDO: { codigo: string; nombre: string; esFinal: boolean }[] = [
  { codigo: "001", nombre: "Solicitado", esFinal: false },
  { codigo: "002", nombre: "Aceptado", esFinal: false },
  { codigo: "003", nombre: "En preparación", esFinal: false },
  { codigo: "004", nombre: "Listo para entregar", esFinal: false },
  { codigo: "005", nombre: "En camino", esFinal: false },
  { codigo: "006", nombre: "Llegando", esFinal: false },
  { codigo: "007", nombre: "Entregado", esFinal: true },
  { codigo: "008", nombre: "Rechazado", esFinal: true },
  { codigo: "009", nombre: "Cancelado", esFinal: true },
];

export const CODIGO_RECHAZADO = "008";

// Estado siguiente en la línea normal 001 → 002 → ... → 007. Devuelve null si
// el actual ya es final (007/008/009) — ahí no hay "siguiente", solo se puede
// rechazar/cancelar explícitamente desde el detalle.
export const getSiguienteEstado = (codigoActual: string) => {
  const idx = ESTADOS_PEDIDO.findIndex((e) => e.codigo === codigoActual);
  if (idx === -1 || ESTADOS_PEDIDO[idx].esFinal) return null;
  return ESTADOS_PEDIDO[idx + 1] ?? null;
};
