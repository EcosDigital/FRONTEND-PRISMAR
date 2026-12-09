import api from "../../services/axios";
import type { EspacioComercialConfig, Playlist, AdVideo, PublicPlayback } from "./types";

const BASE = "/espacio-comercial";

// ─── Config ─────────────────────────────────────────────────────────────────

export const GetConfigApi = async (): Promise<EspacioComercialConfig> => {
  const res = await api.get(`${BASE}/config`);
  return res.data;
};

export const UpdateConfigApi = async (data: {
  frecuencia_ads: number;
  activo: boolean;
}): Promise<EspacioComercialConfig> => {
  const res = await api.put(`${BASE}/config`, data);
  return res.data.data;
};

// ─── Playlists ──────────────────────────────────────────────────────────────

export const ListPlaylistsApi = async (): Promise<Playlist[]> => {
  const res = await api.get(`${BASE}/playlists`);
  return res.data.data;
};

export const CreatePlaylistApi = async (data: { nombre: string; orden?: number }) => {
  const res = await api.post(`${BASE}/playlists`, data);
  return res.data;
};

export const UpdatePlaylistApi = async (
  id: number,
  data: { nombre: string; orden: number; activo: boolean }
) => {
  const res = await api.put(`${BASE}/playlists/${id}`, data);
  return res.data;
};

export const DeletePlaylistApi = async (id: number) => {
  const res = await api.delete(`${BASE}/playlists/${id}`);
  return res.data;
};

// ─── Videos de playlist ───────────────────────────────────────────────────────

export const AddVideoApi = async (
  playlistId: number,
  data: { youtube_url: string; orden?: number }
) => {
  const res = await api.post(`${BASE}/playlists/${playlistId}/videos`, data);
  return res.data;
};

export const UpdateVideoApi = async (
  videoId: number,
  data: { youtube_url: string; orden: number }
) => {
  const res = await api.put(`${BASE}/videos/${videoId}`, data);
  return res.data;
};

export const DeleteVideoApi = async (videoId: number) => {
  const res = await api.delete(`${BASE}/videos/${videoId}`);
  return res.data;
};

// ─── Ads ────────────────────────────────────────────────────────────────────

export const ListAdsApi = async (): Promise<AdVideo[]> => {
  const res = await api.get(`${BASE}/ads`);
  return res.data.data;
};

export const UploadAdApi = async (
  file: File,
  nombre: string,
  orden: number,
  onProgress?: (percent: number) => void
) => {
  const form = new FormData();
  form.append("video", file);
  form.append("nombre", nombre);
  form.append("orden", String(orden));

  const res = await api.post(`${BASE}/ads`, form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (evt) => {
      if (onProgress && evt.total) {
        onProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });
  return res.data.data as AdVideo;
};

export const UpdateAdApi = async (
  id: number,
  data: { nombre: string; orden: number; activo: boolean }
) => {
  const res = await api.put(`${BASE}/ads/${id}`, data);
  return res.data;
};

export const DeleteAdApi = async (id: number) => {
  const res = await api.delete(`${BASE}/ads/${id}`);
  return res.data;
};

// ─── Público (pantalla de reproducción) ──────────────────────────────────────

export const GetPlaybackApi = async (): Promise<PublicPlayback> => {
  const res = await api.get(`${BASE}/public`);
  return res.data;
};
