export interface ArticuloRequest {
  codigo:               string;
  nombre:               string;
  descripcion:          string;
  id_tipo_articulo:     number;
  id_unidad_medida:     number;
  factor_unidad_base:   number;
  id_forma_farmaceutica?: number;
  id_presentacion?:     number;
  is_active:            boolean;
}

export interface ArticuloResponse {
  id:               number;
  codigo:           string;
  nombre:           string;
  grupo_articulo:   string;
  unidad_medida:    string;
  factor_unidad_base: number;
  is_active:        boolean;
}

export interface ArticuloResponseFull {
  id:                    number;
  codigo:                string;
  nombre:                string;
  descripcion:           string;
  id_tipo_articulo:      number;
  grupo_articulo:        string;
  id_unidad_medida:      number;
  unidad_medida:         string;
  factor_unidad_base:    number;
  id_forma_farmaceutica?: number;
  id_presentacion?:      number;
  is_active:             boolean;
  imagen_url?:           string;
}



export interface PlanoArticuloRow {
  CODIGO:               string;
  NOMBRE:               string;
  DESCRIPCION:          string;
  ID_TIPO_ARTICULO:     string;
  ID_UNIDAD_MEDIA:      string;
  FACTOR_BASE:          number;
  ID_FORMA_FARMACEUTICA: string;
  ID_PRESETACION:       string;
  ESTADO:               string;
}
 
export interface ImportArticulosResponse {
  creados:      number;
  actualizados: number;
  errores:      number;
  detalle: {
    fila:    number;
    codigo:  string;
    accion:  string;
    error?:  string;
  }[];
}