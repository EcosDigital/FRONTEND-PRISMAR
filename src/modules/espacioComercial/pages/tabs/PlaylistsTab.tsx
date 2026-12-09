import React, { useEffect, useState } from "react";
import {
  PlusIcon,
  TrashIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  LinkIcon,
} from "@heroicons/react/24/outline";
import type { Playlist } from "../../types";
import { isValidYouTubeUrl } from "../../utils/youtube";
import {
  ListPlaylistsApi,
  CreatePlaylistApi,
  DeletePlaylistApi,
  AddVideoApi,
  DeleteVideoApi,
} from "../../api";

const PlaylistsTab: React.FC = () => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [nuevaPlaylist, setNuevaPlaylist] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [nuevaUrl, setNuevaUrl] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);

  const cargar = async () => {
    setLoading(true);
    try {
      const data = await ListPlaylistsApi();
      setPlaylists(data);
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar las playlists");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const handleCrearPlaylist = async () => {
    if (!nuevaPlaylist.trim()) return;
    try {
      await CreatePlaylistApi({ nombre: nuevaPlaylist.trim(), orden: playlists.length });
      setNuevaPlaylist("");
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo crear la playlist");
    }
  };

  const handleEliminarPlaylist = async (id: number) => {
    if (!confirm("¿Eliminar esta playlist y todos sus videos?")) return;
    try {
      await DeletePlaylistApi(id);
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo eliminar la playlist");
    }
  };

  const handleAgregarVideo = async (playlistId: number) => {
    const url = (nuevaUrl[playlistId] || "").trim();
    if (!url) return;
    if (!isValidYouTubeUrl(url)) {
      setError("La URL no parece ser un video válido de YouTube");
      return;
    }
    setError(null);
    try {
      const playlist = playlists.find((p) => p.id === playlistId);
      await AddVideoApi(playlistId, { youtube_url: url, orden: playlist?.videos.length || 0 });
      setNuevaUrl((prev) => ({ ...prev, [playlistId]: "" }));
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo agregar el video");
    }
  };

  const handleEliminarVideo = async (videoId: number) => {
    try {
      await DeleteVideoApi(videoId);
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo eliminar el video");
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Crear nueva playlist */}
      <div className="flex gap-2">
        <input
          type="text"
          value={nuevaPlaylist}
          onChange={(e) => setNuevaPlaylist(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCrearPlaylist()}
          placeholder="Nombre de la nueva playlist (ej. Éxitos 2026)"
          className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-blue"
        />
        <button
          onClick={handleCrearPlaylist}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-brand-blue to-brand-violet text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <PlusIcon className="w-4 h-4" />
          Nueva playlist
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-brand-blue animate-spin" />
        </div>
      ) : playlists.length === 0 ? (
        <div className="text-center py-10 text-gray-500 dark:text-gray-400 text-sm">
          Aún no hay playlists. Crea la primera arriba.
        </div>
      ) : (
        <div className="space-y-3">
          {playlists.map((playlist, idx) => {
            const isExpanded = expandedId === playlist.id;
            return (
              <div
                key={playlist.id}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden"
              >
                <div className="flex items-center justify-between p-3">
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : playlist.id)}
                    className="flex items-center gap-2 flex-1 text-left"
                  >
                    <span className="w-6 h-6 flex items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue text-xs font-semibold">
                      {idx + 1}
                    </span>
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {playlist.nombre}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      ({playlist.videos.length} video{playlist.videos.length !== 1 ? "s" : ""})
                    </span>
                    {isExpanded ? (
                      <ChevronUpIcon className="w-4 h-4 text-gray-400 ml-auto" />
                    ) : (
                      <ChevronDownIcon className="w-4 h-4 text-gray-400 ml-auto" />
                    )}
                  </button>
                  <button
                    onClick={() => handleEliminarPlaylist(playlist.id)}
                    className="ml-3 p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    title="Eliminar playlist"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>

                {isExpanded && (
                  <div className="px-3 pb-3 border-t border-gray-100 dark:border-gray-700 pt-3 space-y-2">
                    {playlist.videos.map((video) => (
                      <div
                        key={video.id}
                        className="flex items-center gap-2 text-sm bg-gray-50 dark:bg-gray-900/40 rounded-md px-2.5 py-1.5"
                      >
                        <LinkIcon className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="truncate flex-1 text-gray-700 dark:text-gray-300">
                          {video.youtube_url}
                        </span>
                        <button
                          onClick={() => handleEliminarVideo(video.id)}
                          className="text-gray-400 hover:text-red-600 flex-shrink-0"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={nuevaUrl[playlist.id] || ""}
                        onChange={(e) =>
                          setNuevaUrl((prev) => ({ ...prev, [playlist.id]: e.target.value }))
                        }
                        onKeyDown={(e) =>
                          e.key === "Enter" && handleAgregarVideo(playlist.id)
                        }
                        placeholder="Pega la URL del video de YouTube"
                        className="flex-1 px-3 py-1.5 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                      />
                      <button
                        onClick={() => handleAgregarVideo(playlist.id)}
                        className="px-3 py-1.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                      >
                        Agregar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PlaylistsTab;
