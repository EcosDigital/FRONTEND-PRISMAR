export interface TrasladoDetalleRequest {
  id_articulo:  number;
  lote:         string;
  cantidad:     number;
  observacion:  string;
}

export interface TrasladoRequest {
  id_comprobante:     number;
  id_bodega_origen:   number;
  id_bodega_destino:  number;
  referencia_externa: string;
  observaciones:      string;
  fecha_movimiento:   string;
  detalle:            TrasladoDetalleRequest[];
}

export interface TrasladoResponse {
  id_movimiento:      number;
  id_mov_comprobante: number;
  consecutivo:        number;
  prefijo:            string;
}

export interface TrasladoListResponse {
  id:                 number;
  consecutivo:        number;
  prefijo:            string;
  fecha_movimiento:   string;
  bodega_origen:      string;
  bodega_destino:     string;
  referencia_externa: string;
  estado:             string;
}

export interface TrasladoDetalleResponse {
  id_articulo:   number;
  codigo:        string;
  nombre:        string;
  unidad_medida: string;
  lote:          string;
  cantidad:      number;
  observacion:   string;
}

export interface TrasladoFullResponse {
  id:                 number;
  consecutivo:        number;
  prefijo:            string;
  comprobante:        string;
  fecha_movimiento:   string;
  bodega_origen:      string;
  bodega_destino:     string;
  referencia_externa: string;
  observaciones:      string;
  estado:             string;
  detalle:            TrasladoDetalleResponse[];
}

// ─── Refs ─────────────────────────────────────────────────────
export interface RefBodega {
  id:     number;
  codigo: string;
  nombre: string;
}

export interface RefLote {
  lote:         string; // "" = sin lote
  stock_actual: number;
}

export interface RefComprobanteTraslado {
  id:      number;
  nombre:  string;
  prefijo: string;
}