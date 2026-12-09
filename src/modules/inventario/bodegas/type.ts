export interface BodegaRequest {
  id_tipo_bodega: number;
  codigo: string;
  id_sede: number;
  nombre: string;
  descripcion: string;
  is_central: boolean;
  permite_ventas: boolean;
  stock_minimo_global: number;
  stock_maximo_global: number;
  alerta_stock: boolean;
  aplica_mov_contable: boolean;
  is_active: boolean;
}

export interface BodegaResponse {
  id: number;
  codigo: string;
  nombre: string;
  tipo_bodega: string;
  is_central: boolean;
  permite_ventas: boolean;
  is_active: boolean;
}

export interface BodegaResponseFull {
  id: number;
  id_tipo_bodega: number;
  tipo_bodega: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  is_central: boolean;
  permite_ventas: boolean;
  stock_minimo_global: number;
  stock_maximo_global: number;
  alerta_stock: boolean;
  aplica_mov_contable: boolean;
  is_active: boolean;
}
