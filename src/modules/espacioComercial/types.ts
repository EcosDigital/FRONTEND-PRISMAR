// ─── Espejo de las respuestas del backend (schema.go) ────────────────────────

export interface EspacioComercialConfig {
  id: number;
  frecuencia_ads: number;
  activo: boolean;
}

export interface PlaylistVideo {
  id: number;
  playlist_id: number;
  youtube_url: string;
  orden: number;
}

export interface Playlist {
  id: number;
  nombre: string;
  orden: number;
  activo: boolean;
  videos: PlaylistVideo[];
}

export interface AdVideo {
  id: number;
  nombre: string;
  url: string;
  orden: number;
  activo: boolean;
  tamano_bytes: number;
  mime_type: string;
}

export interface PublicPlayback {
  frecuencia_ads: number;
  playlists: Playlist[];
  ads: AdVideo[];
}
