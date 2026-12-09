export interface CostosRequest {
  codigo: string;
  nombre: string;
  id_area: number | null;
  id_unidad: number | null;
  is_active: boolean;
}

export interface CostosResponse {
  id: number;
  codigo: string;
  nombre: string;
  id_area: number | null;
  area: string;
  id_unidad: number | null;
  unidad: string;
  is_active: boolean;
}