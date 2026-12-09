// ─── type.ts ──────────────────────────────────────────────────
export interface BajaDetalleRequest {
  id_articulo:           number;
  lote:                  string;
  cantidad:              number;
  id_subtipo_movimiento: number; // 0 = hereda el del encabezado
  observacion:           string;
}

export interface BajaRequest {
  id_comprobante:        number;
  id_bodega:             number;
  id_subtipo_movimiento: number; // subtipo general del documento (obligatorio)
  referencia_externa:    string;
  observaciones:         string;
  fecha_movimiento:      string;
  detalle:               BajaDetalleRequest[];
}

export interface BajaResponse {
  id_movimiento:      number;
  id_mov_comprobante: number;
  consecutivo:        number;
  prefijo:            string;
}

export interface BajaListResponse {
  id:                 number;
  consecutivo:        number;
  prefijo:            string;
  fecha_movimiento:   string;
  bodega:             string;
  referencia_externa: string;
  estado:             string;
  total_costo:        number;
}

export interface BajaDetalleResponse {
  id_articulo:    number;
  codigo:         string;
  nombre:         string;
  unidad_medida:  string;
  lote:           string;
  cantidad:       number;
  tipo_baja:      string;
  costo_unitario: number;
  costo_total:    number;
  observacion:    string;
}

export interface BajaFullResponse {
  id:                 number;
  consecutivo:        number;
  prefijo:            string;
  comprobante:        string;
  fecha_movimiento:   string;
  bodega:             string;
  referencia_externa: string;
  observaciones:      string;
  estado:             string;
  total_costo:        number;
  detalle:            BajaDetalleResponse[];
}

export interface RefSubtipoMovimiento {
  id:                  number;
  id_tipo_movimiento:  number;
  codigo:              string;
  nombre:              string;
}

export interface RefComprobanteBaja {
  id:      number;
  nombre:  string;
  prefijo: string;
}

export interface RefLoteBaja {
  lote:         string;
  stock_actual: number;
}