import api from "../../../services/axios";
import {
  APIResponse,
  ActualizarParteInteresadaRequest,
  ActualizarProyectoRequest,
  CatalogoResponse,
  Comentario,
  CrearComentarioRequest,
  CrearEvidenciaRequest,
  CrearParteInteresadaRequest,
  CrearProyectoRequest,
  Evidencia,
  FiltrosProyecto,
  ParteInteresada,
  Proyecto,
} from "./types";

const BASE = "/organizacion/proyectos";

// ─── Catálogos ────────────────────────────────────────────────────────────────

// GET /organizacion/proyectos/catalogos
export const GetCatalogosProyectosApi = async (): Promise<CatalogoResponse> => {
  const res = await api.get<APIResponse<CatalogoResponse>>(`${BASE}/catalogos`);
  return res.data.data ?? { estados: [], prioridades: [] };
};

// ─── Proyectos ────────────────────────────────────────────────────────────────

// GET /organizacion/proyectos
export const GetProyectosApi = async (
  filtros?: Partial<FiltrosProyecto>
): Promise<Proyecto[]> => {
  const params: Record<string, string> = {};
  if (filtros?.id_estado)      params.id_estado      = String(filtros.id_estado);
  if (filtros?.id_prioridad)   params.id_prioridad   = String(filtros.id_prioridad);
  if (filtros?.id_responsable) params.id_responsable = String(filtros.id_responsable);
  if (filtros?.busqueda?.trim()) params.busqueda     = filtros.busqueda.trim();

  const res = await api.get<APIResponse<Proyecto[]>>(BASE, { params });
  return res.data.data ?? [];
};

// GET /organizacion/proyectos/:id
export const GetProyectoByIdApi = async (id: number): Promise<Proyecto> => {
  const res = await api.get<APIResponse<Proyecto>>(`${BASE}/${id}`);
  return res.data.data!;
};

// POST /organizacion/proyectos
export const CrearProyectoApi = async (
  data: CrearProyectoRequest
): Promise<Proyecto> => {
  const res = await api.post<APIResponse<Proyecto>>(BASE, data);
  return res.data.data!;
};

// PUT /organizacion/proyectos/:id
export const ActualizarProyectoApi = async (
  id: number,
  data: ActualizarProyectoRequest
): Promise<Proyecto> => {
  const res = await api.put<APIResponse<Proyecto>>(`${BASE}/${id}`, data);
  return res.data.data!;
};

// DELETE /organizacion/proyectos/:id
export const EliminarProyectoApi = async (id: number): Promise<void> => {
  await api.delete(`${BASE}/${id}`);
};

// ─── Partes interesadas ───────────────────────────────────────────────────────

// GET /organizacion/proyectos/:id/partes-interesadas
export const GetPartesInteresadasApi = async (
  idProyecto: number
): Promise<ParteInteresada[]> => {
  const res = await api.get<APIResponse<ParteInteresada[]>>(
    `${BASE}/${idProyecto}/partes-interesadas`
  );
  return res.data.data ?? [];
};

// POST /organizacion/proyectos/:id/partes-interesadas
export const CrearParteInteresadaApi = async (
  idProyecto: number,
  data: CrearParteInteresadaRequest
): Promise<ParteInteresada> => {
  const res = await api.post<APIResponse<ParteInteresada>>(
    `${BASE}/${idProyecto}/partes-interesadas`,
    data
  );
  return res.data.data!;
};

// PUT /organizacion/proyectos/:id/partes-interesadas/:pid
export const ActualizarParteInteresadaApi = async (
  idProyecto: number,
  pid: number,
  data: ActualizarParteInteresadaRequest
): Promise<ParteInteresada> => {
  const res = await api.put<APIResponse<ParteInteresada>>(
    `${BASE}/${idProyecto}/partes-interesadas/${pid}`,
    data
  );
  return res.data.data!;
};

// DELETE /organizacion/proyectos/:id/partes-interesadas/:pid
export const EliminarParteInteresadaApi = async (
  idProyecto: number,
  pid: number
): Promise<void> => {
  await api.delete(`${BASE}/${idProyecto}/partes-interesadas/${pid}`);
};

// ─── Bitácora ─────────────────────────────────────────────────────────────────

// GET /organizacion/proyectos/:id/bitacora
export const GetBitacoraApi = async (
  idProyecto: number
): Promise<Comentario[]> => {
  const res = await api.get<APIResponse<Comentario[]>>(
    `${BASE}/${idProyecto}/bitacora`
  );
  return res.data.data ?? [];
};

// POST /organizacion/proyectos/:id/bitacora
export const CrearComentarioApi = async (
  idProyecto: number,
  data: CrearComentarioRequest
): Promise<Comentario> => {
  const res = await api.post<APIResponse<Comentario>>(
    `${BASE}/${idProyecto}/bitacora`,
    data
  );
  return res.data.data!;
};

// ─── Evidencias ───────────────────────────────────────────────────────────────

// POST /organizacion/proyectos/:id/bitacora/:cid/evidencias
export const CrearEvidenciaApi = async (
  idProyecto: number,
  idComentario: number,
  data: CrearEvidenciaRequest
): Promise<Evidencia> => {
  const res = await api.post<APIResponse<Evidencia>>(
    `${BASE}/${idProyecto}/bitacora/${idComentario}/evidencias`,
    data
  );
  return res.data.data!;
};

// DELETE /organizacion/proyectos/:id/bitacora/:cid/evidencias/:eid
export const EliminarEvidenciaApi = async (
  idProyecto: number,
  idComentario: number,
  eid: number
): Promise<void> => {
  await api.delete(
    `${BASE}/${idProyecto}/bitacora/${idComentario}/evidencias/${eid}`
  );
};