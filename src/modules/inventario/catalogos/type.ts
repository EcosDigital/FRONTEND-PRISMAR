export interface CatalogoRequest {
  id_sede: number;
  nombre: string;
  descripcion: string;
}

export interface CatalogoUpdateRequest {
  nombre: string;
  descripcion: string;
  is_active: boolean;
}

export interface CatalogoResponse {
  id: number;
  codigo: string;
  nombre: string;
  sede: string;
  is_active: boolean;
}

export interface CatalogoResponseFull {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  id_sede: number;
  sede: string;
  is_active: boolean;
}

// Forma combinada usada solo por el formulario (crear + editar comparten un
// mismo FormBuilder, aunque el backend los reciba como dos payloads distintos).
export interface CatalogoFormValues {
  id_sede: number;
  nombre: string;
  descripcion: string;
  is_active: boolean;
}

// ─── Detalle: artículos publicados dentro de un catálogo ────────────────────

export interface CatalogoArticuloRequest {
  id_articulo: number;
  precio_publico: number;
  aplica_domicilio: boolean;
}

export interface CatalogoArticuloResponse {
  id: number;
  id_articulo: number;
  codigo_articulo: string;
  nombre_articulo: string;
  imagen_url: string;
  precio_publico: number;
  aplica_domicilio: boolean;
}
