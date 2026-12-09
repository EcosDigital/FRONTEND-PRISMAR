import api from "../../../services/axios";

export interface SearchArticuloResult {
  id:              number;
  codigo:          string;
  nombre:          string;
  grupo_articulo:  string;
  unidad_medida:   string;
  factor_unidad_base: number;
}

/**
 * Busca artículos por nombre o código.
 * Retorna { data: SearchArticuloResult[] }
 * Uso: await searchArticulosApi("lomo")
 */
export const searchArticulosApi = async (
  nombreCodigo: string,
): Promise<{ data: SearchArticuloResult[] }> => {
  const res = await api.get("/inventario/articulos/search", {
    params: { q: nombreCodigo },
  });
  // El backend devuelve { data: [...] }
  return res.data;
};