// ─── Detalle ──────────────────────────────────────────────────────────────────

export interface OrdenDetalleRequest {
  id_articulo:           number;
  id_proveedor_linea?:   number;
  id_unidad_medida:      number;
  cantidad_ordenada:     number;
  precio_unitario:       number;
  descuento_porcentaje:  number;
  id_impuesto_iva?:      number;
  observacion?:          string;
}

export interface OrdenDetalleResponse {
  id:                   number;
  id_articulo:          number;
  codigo_articulo:      string;
  nombre_articulo:      string;
  id_unidad_medida:     number;
  unidad_medida:        string;
  cantidad_ordenada:    number;
  cantidad_recibida:    number;
  precio_unitario:      number;
  descuento_porcentaje: number;
  valor_descuento:      number;
  porcentaje_iva:       number;
  valor_iva:            number;
  valor_total:          number;
  id_impuesto_iva?:     number;
  nombre_impuesto:      string;
  observacion:          string;
}

// ─── Encabezado ───────────────────────────────────────────────────────────────

export interface OrdenCompraRequest {
  id_comprobante:    number;
  id_proveedor:      number;
  id_bodega_destino: number;
  fecha_entrega_est?: string;
  id_solicitud?:     number;
  valor_flete:       number;
  id_impuesto_flete?: number;
  observaciones?:    string;
  documento_soporte?: string;
  detalle:           OrdenDetalleRequest[];
}

export interface OrdenCompraResponse {
  id:              number;
  numero_orden:    string;
  tipo_orden:      string;
  estado:          string;
  proveedor:       string;
  bodega_destino:  string;
  fecha_movimiento:string;
  fecha_entrega:   string;
  valor_total:     number;
  cantidad_items:  number;
  es_directa:      boolean;
}

export interface OrdenCompraResponseFull {
  id:                number;
  id_mov_comprobante:number;
  numero_orden:      string;
  tipo_orden:        string;
  estado:            string;
  id_proveedor:      number;
  proveedor:         string;
  id_bodega_destino: number;
  bodega_destino:    string;
  id_solicitud?:     number;
  fecha_movimiento:  string;
  fecha_entrega_est: string;
  documento_soporte: string;
  valor_movimiento:  number;
  valor_descuento:   number;
  valor_impuesto:    number;
  valor_flete:       number;
  valor_total:       number;
  observaciones:     string;
  detalle:           OrdenDetalleResponse[];
}

// ─── Referencias ──────────────────────────────────────────────────────────────

export interface RefComprobante  { id: number; nombre_comprobante: string; prefijo_comprobante: string; }
export interface RefProveedor    { id: number; nombre_razon: string; identificacion: string; }
export interface RefBodega       { id: number; codigo: string; nombre: string; }
export interface RefImpuesto     { id: number; codigo: string; nombre: string; porcentaje: number; }
export interface RefUnidadMedida { id: number; nombre: string; }
export interface RefArticuloCompra {
  id: number; codigo: string; nombre: string;
  unidad_medida: string; id_unidad: number;
}

export interface ReferenciasOrden {
  comprobantes: RefComprobante[];
  proveedores:  RefProveedor[];
  bodegas:      RefBodega[];
  impuestos:    RefImpuesto[];
  unidades:     RefUnidadMedida[];
}

// ─── Item local (frontend — cálculos en tiempo real) ──────────────────────────

export interface ItemOrden {
  _key:                string;
  id_articulo:         number;
  codigo_articulo:     string;
  nombre_articulo:     string;
  id_unidad_medida:    number;
  unidad_medida:       string;
  cantidad_ordenada:   number;
  precio_unitario:     number;
  descuento_porcentaje:number;
  id_impuesto_iva?:    number;
  porcentaje_iva:      number;
  nombre_impuesto:     string;
  // calculados
  valor_descuento:     number;
  valor_iva:           number;
  valor_total:         number;
  observacion:         string;
}

// Estados del comprobante
export type EstadoOrden =
  | "BORRADOR"
  | "PENDIENTE_AUTORIZACION"
  | "AUTORIZADO"
  | "APLICADO"
  | "ANULADO"
  | "RECHAZADO";

export const ESTADO_BADGE: Record<EstadoOrden, string> = {
  BORRADOR:               "bg-gray-100   text-gray-700   dark:bg-gray-800   dark:text-gray-300",
  PENDIENTE_AUTORIZACION: "bg-amber-100  text-amber-800  dark:bg-amber-900/40  dark:text-amber-300",
  AUTORIZADO:             "bg-blue-100   text-blue-800   dark:bg-blue-900/40   dark:text-blue-300",
  APLICADO:               "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  ANULADO:                "bg-red-100    text-red-800    dark:bg-red-900/40    dark:text-red-300",
  RECHAZADO:              "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
};

export const ESTADO_LABEL: Record<EstadoOrden, string> = {
  BORRADOR:               "Borrador",
  PENDIENTE_AUTORIZACION: "Pendiente",
  AUTORIZADO:             "Autorizado",
  APLICADO:               "Aplicado",
  ANULADO:                "Anulado",
  RECHAZADO:              "Rechazado",
};