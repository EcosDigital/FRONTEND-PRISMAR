import api from "../../../../services/axios";
import { KardexRequest, KardexResponse, RefLoteKardex, RefBodegaKardex } from "./type";

// GET /inventario/kardex?id_articulo=&id_bodega=&lote=&fecha_inicio=&fecha_fin=
export const GetKardexApi = async (params: KardexRequest): Promise<KardexResponse> => {
  const res = await api.get("/inventario/kardex", { params });
  return res.data;
};

// GET /inventario/kardex/ref/lotes?id_articulo=&id_bodega=
export const GetLotesKardexApi = async (
  idArticulo: number,
  idBodega: number,
): Promise<RefLoteKardex[]> => {
  const res = await api.get("/inventario/kardex/ref/lotes", {
    params: { id_articulo: idArticulo, id_bodega: idBodega },
  });
  return res.data ?? [];
};

export type { KardexRequest, KardexResponse, RefLoteKardex, RefBodegaKardex };