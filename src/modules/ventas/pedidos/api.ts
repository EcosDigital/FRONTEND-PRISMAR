import api from "../../../services/axios";
import { CambiarEstadoRequest } from "./type";

export const PedidosRecentsApi = async () => {
  const res = await api.get("/ventas/pedidos");
  return res;
};

export const GetPedidoByIDApi = async (id: number) => {
  const res = await api.get(`/ventas/pedidos/${id}`);
  return res.data;
};

export const UpdateEstadoPedidoApi = async (id: number, data: CambiarEstadoRequest) => {
  const res = await api.put(`/ventas/pedidos/${id}/estado`, data);
  return res.data;
};
