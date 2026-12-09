export interface EntradaDetalleRequest {
  id_articulo:    number;
  id_proveedor?:  number;
  marca:          string;
  lote:           string;
  cantidad:       number;
  valor_unitario: number;
  id_impuesto?:   number;
  observacion:    string;
}

export interface EntradaRequest {
  id_comprobante:     number;
  id_bodega:          number;
  id_tercero?:        number;
  referencia_externa: string;
  observaciones:      string;
  fecha_movimiento:   string;
  detalle:            EntradaDetalleRequest[];
}

export interface EntradaResponse {
  id_movimiento:      number;
  id_mov_comprobante: number;
  consecutivo:        number;
  prefijo:            string;
}

export interface EntradaListResponse {
  id:                 number;
  consecutivo:        number;
  prefijo:            string;
  fecha_movimiento:   string;
  proveedor:          string;
  referencia_externa: string;
  bodega:             string;
  valor_total:        number;
  estado:             string;
}

export interface EntradaDetalleResponse {
  id_articulo:    number;
  codigo:         string;
  nombre:         string;
  unidad_medida:  string;
  marca:          string;
  lote:           string;
  cantidad:       number;
  valor_unitario: number;
  valor_impuesto: number;
  valor_total:    number;
  observacion:    string;
}

export interface EntradaFullResponse {
  id:                 number;
  consecutivo:        number;
  prefijo:            string;
  comprobante:        string;
  fecha_movimiento:   string;
  bodega:             string;
  proveedor:          string;
  referencia_externa: string;
  observaciones:      string;
  estado:             string;
  valor_subtotal:     number;
  valor_impuesto:     number;
  valor_total:        number;
  detalle:            EntradaDetalleResponse[];
}

// ─── Refs ─────────────────────────────────────────────────────
export interface RefComprobante {
  id:      number;
  nombre:  string;
  prefijo: string;
}

export interface RefImpuesto {
  id:          number;
  nombre:      string;
  porcentaje:  number;
}

export interface ArticuloExistencia {
  id_articulo:    number;
  codigo:         string;
  nombre:         string;
  unidad_medida:  string;
  stock_actual:   number;
  costo_promedio: number;
}