// ─── Requests ─────────────────────────────────────────────────────────────────

export interface CuentaContableRequest {
  codigo_cuenta:         string;
  nombre_cuenta:         string;
  id_cuenta_padre?:      number;
  id_naturaleza:         number;
  id_tipo_cuenta?:       number;
  id_nivel_cuenta:       number;
  permite_movimientos:   boolean;
  requiere_tercero:      boolean;
  requiere_centro_costo: boolean;
  is_active:             boolean;
}

// ─── Responses ────────────────────────────────────────────────────────────────

export interface CuentaContableResponse {
  id:                    number;
  codigo_cuenta:         string;
  nombre_cuenta:         string;
  cuenta_padre:          string;
  naturaleza:            string;
  tipo_cuenta:           string;
  nivel_cuenta:          string;
  permite_movimientos:   boolean;
  requiere_tercero:      boolean;
  requiere_centro_costo: boolean;
  is_active:             boolean;
}

export interface CuentaContableResponseFull {
  id:                    number;
  codigo_cuenta:         string;
  nombre_cuenta:         string;
  id_cuenta_padre?:      number;
  cuenta_padre:          string;
  id_naturaleza:         number;
  naturaleza:            string;
  id_tipo_cuenta?:       number;
  tipo_cuenta:           string;
  id_nivel_cuenta:       number;
  nivel_cuenta:          string;
  permite_movimientos:   boolean;
  requiere_tercero:      boolean;
  requiere_centro_costo: boolean;
  is_active:             boolean;
}

// ─── Referencias ──────────────────────────────────────────────────────────────

export interface RefItem {
  id:     number;
  nombre: string;
}

export interface RefCuentaPadre {
  id:            number;
  codigo_cuenta: string;
  nombre_cuenta: string;
  nivel_cuenta:  string;
}

export interface ReferenciasContables {
  naturalezas:   RefItem[];
  tipos_cuenta:  RefItem[];
  niveles:       RefItem[];
  cuentas_padre: RefCuentaPadre[];
}

// ─── Carga masiva ─────────────────────────────────────────────────────────────
 
// Columnas exactas del plano plantillaPUC.xlsx
export interface PlanoCuentaRow {
  CODIGO_CUENTA:           string;
  NOMBRE:                  string;
  CUENTA_PADRE:            string;
  ID_NATURALEZA:           string;
  ID_TIPO_CUENTA:          string;
  NIVEL_CUENTA:            string | number;
  "PERMITE MOVIMIENTOS":   string; // clave con espacio — igual que en el Excel
  REQUIERE_TERCEROS:       string;
  REQUIERE_CENTROS_COSTO:  string;
  ESTADO:                  string;
}
 
export interface ImportCuentaRowResult {
  fila:    number;
  codigo:  string;
  accion:  "creada" | "actualizada" | "error";
  error?:  string;
}
 
export interface ImportCuentasResponse {
  creadas:      number;
  actualizadas: number;
  errores:      number;
  detalle:      ImportCuentaRowResult[];
}
 
// Estado que muestra el frontend en la tabla de preview
export type CuentaPreviewStatus = "nueva" | "actualizar" | "error";
 
export interface CuentaPreviewRow {
  _rowNum:              number;
  status:               CuentaPreviewStatus;
  errors:               string[];
  // Campos resueltos / en crudo
  codigo_cuenta:        string;
  nombre:               string;
  cuenta_padre:         string;  // código (string)
  naturaleza:           string;
  tipo_cuenta:          string;
  nivel_cuenta:         string;
  permite_movimientos:  boolean;
  requiere_tercero:     boolean;
  requiere_centro_costo:boolean;
  is_active:            boolean;
  // ¿Ya existe en el sistema?
  existingId?:          number;
}

// ─── Exportación Excel ────────────────────────────────────────────────────────
 
// Fila que devuelve GET /contabilidad/cuentas/export.
// Los booleanos llegan como true/false desde el backend; la conversión a "Sí"/"No"
// se realiza en el helper buildExcelWorkbook de searchCuentas.tsx antes de
// escribir el archivo con SheetJS.
export interface CuentaExportRow {
  codigo_cuenta:         string;
  nombre_cuenta:         string;
  cuenta_padre:          string;
  naturaleza:            string;
  tipo_cuenta:           string;
  nivel_cuenta:          string;
  permite_movimientos:   boolean;
  requiere_tercero:      boolean;
  requiere_centro_costo: boolean;
  is_active:             boolean;
  created_at:            string; // "DD/MM/YYYY HH:MM" — ya formateado por el backend
}