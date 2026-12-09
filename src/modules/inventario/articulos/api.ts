import api from "../../../services/axios";
import uploadApi from "../../core/upload/api";
import { ArticuloRequest, ImportArticulosResponse, PlanoArticuloRow } from "./type";

export const ArticulosRecentsApi = async () => {
  const res = await api.get("/inventario/articulos");
  return res;
};

export const RegisterArticuloApi = async (data: ArticuloRequest) => {
  const res = await api.post("/inventario/articulos", data);
  return res.data;
};

export const UpdateArticuloApi = async (id: number, data: ArticuloRequest) => {
  const res = await api.put(`/inventario/articulos/${id}`, data);
  return res.data;
};
 
export const GetArticuloByIDApi = async (id: number) => {
  const res = await api.get(`/inventario/articulos/${id}`);
  return res.data;
}

// ── Imagen de producto ──────────────────────────────────────────────────────
// Sube/reemplaza la imagen del artículo. El backend borra el archivo físico
// anterior automáticamente si existía — no hace falta orquestar el borrado
// desde el frontend.
export const UploadArticuloImagenApi = async (id: number, file: File) => {
  const formData = new FormData();
  formData.append("image", file);
  const res = await uploadApi.post(`/inventario/articulos/${id}/imagen`, formData);
  return res.data;
};

// ── Carga masiva ──────────────────────────────────────────────────────────────
 
 
export const ImportArticulosApi = async (data: {
  filas: PlanoArticuloRow[];
}): Promise<ImportArticulosResponse> => {
  const res = await api.post("/inventario/articulos/import", data);
  return res.data;
};

// ── Referencias ───────────────────────────────────────────────────────────────

export const UnidadesMedidaApi = async () => {
  const res = await api.get("/core/ref/inventario/unidades-medida");
  return res;
};
 
export const GruposArticuloApi = async () => {
  const res = await api.get("/core/ref/inventario/grupos-articulo");
  return res;
};

export const PresentacionesApi = async () => {
  const res = await api.get("/core/ref/articulos/presentaciones");
  return res;
};