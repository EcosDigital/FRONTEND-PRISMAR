import api from "../../../services/axios";
import { CatalogoArticuloRequest, CatalogoRequest, CatalogoUpdateRequest } from "./type";

export const CatalogosRecentsApi = async () => {
  const res = await api.get("/inventario/catalogo");
  return res;
};

export const RegisterCatalogoApi = async (data: CatalogoRequest) => {
  const res = await api.post("/inventario/catalogo", data);
  return res.data;
};

export const UpdateCatalogoApi = async (id: number, data: CatalogoUpdateRequest) => {
  const res = await api.put(`/inventario/catalogo/${id}`, data);
  return res.data;
};

export const GetCatalogoByIDApi = async (id: number) => {
  const res = await api.get(`/inventario/catalogo/${id}`);
  return res.data;
};

// ─── Detalle: artículos publicados dentro de un catálogo ────────────────────

export const CatalogoArticulosRecentsApi = async (idCatalogo: number) => {
  const res = await api.get(`/inventario/catalogo/${idCatalogo}/articulos`);
  return res;
};

export const RegisterCatalogoArticuloApi = async (
  idCatalogo: number,
  data: CatalogoArticuloRequest,
) => {
  const res = await api.post(`/inventario/catalogo/${idCatalogo}/articulos`, data);
  return res.data;
};

export const DeleteCatalogoArticuloApi = async (id: number) => {
  const res = await api.delete(`/inventario/catalogo/articulos/${id}`);
  return res.data;
};
