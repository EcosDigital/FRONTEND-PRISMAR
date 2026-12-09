// ─── Tipos internos del frontend ─────────────────────────────

export type EstadoFiado = "al_dia" | "pendiente" | "atrasado";

export interface MovimientoFiado {
  id: number;
  tipo: "fiado" | "abono";
  valor: number;
  nota?: string;
  fecha: Date;
}

export interface Cliente {
  id: number;          // = id_cuenta en el backend
  id_tercero: number;
  nombre: string;
  telefono?: string;
  direccion?: string;
  cedula?: string;
  saldo: number;
  estado: EstadoFiado;
  movimientos: MovimientoFiado[];
}

export interface NuevoClienteForm {
  primer_nombre: string;
  primer_apellido: string;
  cedula: string;
  telefono: string;
  direccion: string;
}

export interface NuevoFiadoForm {
  clienteId?: number;       // id_cuenta existente
  clienteNuevo?: NuevoClienteForm;
  valor: number;
  nota?: string;
}

export interface AbonoForm {
  valor: number;
}

// ─── Requests al backend (espejo de schema.go) ────────────────

export interface RegistrarFiadoRequest {
  // Opción A — cuenta existente
  id_cuenta?: number;
  // Opción B — cliente nuevo
  nombre_cliente?: string;
  apellido_cliente?: string;
  cedula?: string;
  telefono?: string;
  direccion?: string;
  // Movimiento
  id_comprobante: number;
  valor: number;
  observaciones?: string;
  fecha?: string; // YYYY-MM-DD
}

export interface RegistrarAbonoRequest {
  id_cuenta: number;
  id_comprobante: number;
  valor: number;
  observaciones?: string;
  fecha?: string;
}

export interface AnularMovimientoRequest {
  motivo: string;
}

// ─── Responses del backend (espejo de schema.go) ─────────────

export interface CuentaFiadoResponse {
  id_cuenta: number;
  id_tercero: number;
  nombre_cliente: string;
  cedula: string;
  telefono: string;
  direccion: string;
  saldo_actual: number;
  estado_codigo: "01" | "02" | "03"; // 01=Atrasado 02=Pendiente 03=Al día
  estado_nombre: string;
  limite_credito: number | null;
  fecha_apertura: string;
  fecha_cierre: string | null;
  observaciones: string | null;
  fecha_ultimo_movimiento: string | null;
  ultimo_tipo_movimiento: string | null;
}

export interface MovimientoFiadoResponse {
  id_movimiento: number;
  fecha: string;
  tipo_codigo: "01" | "02"; // 01=Fiado 02=Abono
  tipo_nombre: string;
  valor: number;
  observaciones: string;
  saldo_anterior: number;
  saldo_movimiento: number;
  saldo_despues: number;
  documento: string;
  estado_comprobante: string;
  es_anulado: boolean;
}

export interface ResumenCarteraResponse {
  total_cuentas: number;
  cuentas_al_dia: number;
  cuentas_pendientes: number;
  cuentas_atrasadas: number;
  total_cartera: number;
  total_fiados_mes: number;
  total_abonos_mes: number;
}

// ─── Adaptadores backend → frontend ──────────────────────────

const ESTADO_MAP: Record<string, EstadoFiado> = {
  "01": "atrasado",
  "02": "pendiente",
  "03": "al_dia",
};

export function adaptarCuenta(c: CuentaFiadoResponse): Cliente {
  return {
    id:          c.id_cuenta,
    id_tercero:  c.id_tercero,
    nombre:      c.nombre_cliente,
    telefono:    c.telefono  || undefined,
    direccion:   c.direccion || undefined,
    cedula:      c.cedula    || undefined,
    saldo:       c.saldo_actual,
    estado:      ESTADO_MAP[c.estado_codigo] ?? "pendiente",
    movimientos: [],
  };
}

export function adaptarMovimiento(m: MovimientoFiadoResponse): MovimientoFiado {
  return {
    id:    m.id_movimiento,
    tipo:  m.tipo_codigo === "01" ? "fiado" : "abono",
    valor: m.valor,
    nota:  m.observaciones || undefined,
    fecha: new Date(m.fecha),
  };
}