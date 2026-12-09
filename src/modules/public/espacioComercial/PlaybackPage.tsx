import React, { useEffect, useRef, useState } from "react";
import { PlayIcon, ForwardIcon } from "@heroicons/react/24/solid";
import { GetPlaybackApi } from "@/modules/espacioComercial/api";
import type { PublicPlayback, PlaylistVideo } from "@/modules/espacioComercial/types";
import { extractYouTubeId, shuffle } from "@/modules/espacioComercial/utils/youtube";
import YouTubePlayer from "./components/YouTubePlayer";
import AdPlayer from "./components/AdPlayer";

type NowPlaying =
  | { type: "music"; videoId: string; nonce: number }
  | { type: "ad"; adId: number; adUrl: string; nonce: number };

interface Engine {
  playlistIdx: number;
  queue: PlaylistVideo[];
  adIdx: number;
  musicCount: number;
}

let playNonce = 0;

const STORAGE_PREFIX = "esco_";
const storageKey = (suffix: string) => `${STORAGE_PREFIX}${suffix}`;

const FullScreenMessage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="fixed inset-0 bg-black flex items-center justify-center p-6">
    <p className="text-gray-300 text-center text-lg">{children}</p>
  </div>
);

const PlaybackPage: React.FC = () => {
  const [data, setData] = useState<PublicPlayback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [progress, setProgress] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const nowPlayingRef = useRef<NowPlaying | null>(null);
  nowPlayingRef.current = nowPlaying;

  useEffect(() => {
    GetPlaybackApi()
      .then(setData)
      .catch(() => setError("No se pudo cargar esta pantalla. Verifica que Espacio Comercial esté activo."));
  }, []);

  const playNextMusic = (playback: PublicPlayback) => {
    const e = engineRef.current!;
    setProgress(0);

    if (e.queue.length === 0) {
      e.playlistIdx = (e.playlistIdx + 1) % playback.playlists.length;
      localStorage.setItem(storageKey("playlist_idx"), String(e.playlistIdx));
      e.queue = shuffle(playback.playlists[e.playlistIdx].videos);
    }

    const next = e.queue.shift();
    if (!next) return;

    const videoId = extractYouTubeId(next.youtube_url);
    if (!videoId) {
      playNextMusic(playback);
      return;
    }

    setNowPlaying({ type: "music", videoId, nonce: ++playNonce });
  };

  const playNextAd = (playback: PublicPlayback) => {
    setProgress(0);

    if (playback.ads.length === 0) {
      playNextMusic(playback);
      return;
    }

    const e = engineRef.current!;
    const ad = playback.ads[e.adIdx % playback.ads.length];
    e.adIdx = (e.adIdx + 1) % playback.ads.length;
    localStorage.setItem(storageKey("ad_idx"), String(e.adIdx));

    setNowPlaying({ type: "ad", adId: ad.id, adUrl: ad.url, nonce: ++playNonce });
  };

  const advance = () => {
    if (!data || !engineRef.current) return;
    const e = engineRef.current;

    if (nowPlayingRef.current?.type === "ad") {
      playNextMusic(data);
      return;
    }

    e.musicCount += 1;
    localStorage.setItem(storageKey("music_count"), String(e.musicCount));

    if (data.ads.length > 0 && e.musicCount >= data.frecuencia_ads) {
      e.musicCount = 0;
      localStorage.setItem(storageKey("music_count"), "0");
      playNextAd(data);
    } else {
      playNextMusic(data);
    }
  };

  const handleStart = () => {
    if (!data) return;

    const savedPlaylistIdx = Number(localStorage.getItem(storageKey("playlist_idx")) || 0);
    const playlistIdx = savedPlaylistIdx < data.playlists.length ? savedPlaylistIdx : 0;

    engineRef.current = {
      playlistIdx,
      queue: shuffle(data.playlists[playlistIdx].videos),
      adIdx: Number(localStorage.getItem(storageKey("ad_idx")) || 0),
      musicCount: Number(localStorage.getItem(storageKey("music_count")) || 0),
    };

    setStarted(true);
    playNextMusic(data);
    containerRef.current?.requestFullscreen?.().catch(() => {});
  };

  if (error) return <FullScreenMessage>{error}</FullScreenMessage>;
  if (!data) return <FullScreenMessage>Cargando...</FullScreenMessage>;
  if (data.playlists.length === 0) {
    return <FullScreenMessage>Todavía no hay playlists configuradas para esta pantalla.</FullScreenMessage>;
  }

  return (
    <div ref={containerRef} className="fixed inset-0 bg-black">
      {!started ? (
        <button
          onClick={handleStart}
          className="w-full h-full flex flex-col items-center justify-center gap-4 text-white"
        >
          <div className="w-20 h-20 rounded-full bg-gradient-to-r from-brand-blue to-brand-violet flex items-center justify-center">
            <PlayIcon className="w-9 h-9 text-white ml-1" />
          </div>
          <span className="text-lg font-medium">Toca para iniciar</span>
        </button>
      ) : (
        <>
          {nowPlaying?.type === "music" ? (
            <YouTubePlayer
              key={`m-${nowPlaying.nonce}`}
              videoId={nowPlaying.videoId}
              onEnded={advance}
              onError={advance}
              onProgress={setProgress}
            />
          ) : nowPlaying?.type === "ad" ? (
            <AdPlayer
              key={`a-${nowPlaying.nonce}`}
              src={nowPlaying.adUrl}
              onEnded={advance}
              onProgress={setProgress}
            />
          ) : null}

          {/* Controles: barra de progreso + siguiente */}
          <div className="absolute bottom-0 left-0 right-0 flex items-center gap-3 px-4 py-3 bg-gradient-to-t from-black/80 to-transparent">
            <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-white/90 transition-[width] duration-300"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <button
              onClick={advance}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm transition-colors flex-shrink-0"
            >
              <ForwardIcon className="w-4 h-4" />
              Siguiente
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default PlaybackPage;
