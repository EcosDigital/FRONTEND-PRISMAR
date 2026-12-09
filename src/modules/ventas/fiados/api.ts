import api from "../../../services/axios";
import type {
  RegistrarFiadoRequest,
  RegistrarAbonoRequest,
  AnularMovimientoRequest,
} from "./types";

// GET /fiados/cuentas  — lista + buscador (?q=nombre|cedula|telefono)
export const FiadosCuentasApi = async (q?: string) => {
  const res = await api.get("/ventas/fiados/cuentas", { params: q ? { q } : {} });
  return res;
};

// GET /fiados/cuentas/:id
export const GetCuentaByIDApi = async (id: number) => {
  const res = await api.get(`/ventas/fiados/cuentas/${id}`);
  return res.data;
};

// GET /fiados/cuentas/:id/historial  (?fecha_inicio=&fecha_fin= opcionales)
export const GetHistorialCuentaApi = async (
  id: number,
  fechaInicio?: string,
  fechaFin?: string
) => {
  const params: Record<string, string> = {};
  if (fechaInicio) params.fecha_inicio = fechaInicio;
  if (fechaFin)    params.fecha_fin    = fechaFin;
  const res = await api.get(`/ventas/fiados/cuentas/${id}/historial`, { params });
  return res;
};

// POST /fiados/credito  — nueva deuda (crea tercero+cuenta si no existen)
export const RegisterFiadoApi = async (data: RegistrarFiadoRequest) => {
  const res = await api.post("/ventas/fiados/credito", data);
  return res.data;
};

// POST /fiados/abono  — pago parcial o total
export const RegisterAbonoApi = async (data: RegistrarAbonoRequest) => {
  const res = await api.post("/ventas/fiados/abono", data);
  return res.data;
};

// PUT /fiados/movimientos/:id/anular
export const AnularMovimientoApi = async (
  id: number,
  data: AnularMovimientoRequest
) => {
  const res = await api.put(`/ventas/fiados/movimientos/${id}/anular`, data);
  return res.data;
};

// GET /fiados/resumen  — stats del dashboard (?id_sede= opcional)
export const GetResumenCarteraApi = async (idSede?: number) => {
  const res = await api.get("/ventas/fiados/resumen", {
    params: idSede ? { id_sede: idSede } : {},
  });
  return res.data;
};