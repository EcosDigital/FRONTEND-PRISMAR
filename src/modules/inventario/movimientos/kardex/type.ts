// ─── Request ──────────────────────────────────────────────────
export interface KardexRequest {
  id_articulo:  number;
  id_bodega:    number;
  lote:         string;   // opcional — enviar "" para todos los lotes
  fecha_inicio: string;   // YYYY-MM-DD
  fecha_fin:    string;   // YYYY-MM-DD
}

// ─── Empresa ──────────────────────────────────────────────────
export interface EmpresaKardex {
  razon_social:  string;
  nit:           string;
  dv:            string;
  direccion:     string;
  ciudad:        string;
  departamento:  string;
  telefono:      string;
  logo_url:      string;
}

// ─── Cabecera — campos exactos del backend ────────────────────
export interface KardexCabecera {
  id_articulo:     number;
  codigo_articulo: string;
  nombre_articulo: string;
  unidad_medida:   string;
  id_bodega:       number;
  nombre_bodega:   string;
  lote:            string;
  fecha_inicio:    string;
  fecha_fin:       string;
  stock_final:     number;  // último saldo de la función
}

// ─── Fila — campos exactos del backend (kardex_schema.go) ─────
export interface KardexFila {
  fila_orden:         number;
  fecha:              string;
  tipo_movimiento:    string;
  documento:          string;
  referencia_externa: string;
  observaciones:      string;
  cantidad_entrada:   number;
  cantidad_salida:    number;
  costo_unitario:     number;
  saldo_cantidad:     number;
  es_anulado:         boolean;
  motivo_anulacion:   string;
  id_movimiento:      number;
  // clase es enriquecida por la vista v_kardex_movimientos
  // si el backend la incluye bien; si no, se deriva del tipo_movimiento
  clase?:             string;
}

// ─── Response completo — kardex_schema.go KardexReporte ───────
export interface KardexResponse {
  empresa:  EmpresaKardex;
  cabecera: KardexCabecera;
  filas:    KardexFila[];
  // NOTA: total_entradas, total_salidas y saldo_final NO vienen
  // del backend — se calculan en el frontend desde las filas.
}

// ─── Refs para selectores ─────────────────────────────────────
export interface RefBodegaKardex {
  id:     number;
  nombre: string;
  codigo: string;
}

// Backend solo devuelve { lote: string } — sin stock_actual
export interface RefLoteKardex {
  lote: string;
}