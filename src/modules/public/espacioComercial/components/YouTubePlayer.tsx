import React, { useEffect, useRef } from "react";

interface YouTubePlayerProps {
  videoId: string;
  onEnded: () => void;
  onError: () => void;
  onProgress?: (percent: number) => void;
}

// El componente se remonta por completo cada vez que cambia el video
// (el padre le pasa key={videoId}), así que cada instancia crea su propio
// YT.Player una sola vez y lo destruye al desmontar — más simple y robusto
// para una pantalla que corre horas sin recargarse que reutilizar la
// instancia con loadVideoById.
let apiPromise: Promise<void> | null = null;

function loadYouTubeAPI(): Promise<void> {
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve) => {
    const w = window as any;
    if (w.YT && w.YT.Player) {
      resolve();
      return;
    }

    const previousCallback = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      resolve();
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(tag);
    }
  });

  return apiPromise;
}

const YouTubePlayer: React.FC<YouTubePlayerProps> = ({ videoId, onEnded, onError, onProgress }) => {
  // wrapperRef es el único nodo que React gestiona. El div real que se le
  // pasa a YT.Player se crea a mano y se cuelga DENTRO del wrapper: la API
  // de YouTube reemplaza ese nodo por su <iframe> (no lo usa como
  // contenedor), y si le diéramos directamente un nodo gestionado por
  // React, la reconciliación de React intentaría luego removerlo y
  // fallaría con "removeChild: the node is not a child of this node"
  // (crashea el componente y deja la pantalla en blanco).
  const wrapperRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const progressIntervalRef = useRef<number | null>(null);
  const onEndedRef = useRef(onEnded);
  const onErrorRef = useRef(onError);
  const onProgressRef = useRef(onProgress);

  onEndedRef.current = onEnded;
  onErrorRef.current = onError;
  onProgressRef.current = onProgress;

  useEffect(() => {
    let destroyed = false;

    loadYouTubeAPI().then(() => {
      if (destroyed || !wrapperRef.current) return;
      const YT = (window as any).YT;

      // Creamos el <iframe> nosotros mismos (en vez de dejar que YT.Player
      // lo genere) para poder ponerle el atributo "allow" ANTES de que
      // empiece a cargar. Si se lo agregamos después de que YT.Player ya
      // creó el iframe (ej. en onReady), el navegador ya decidió el
      // permiso de autoplay para esa carga y queda pausado sin sonido.
      const params = new URLSearchParams({
        enablejsapi: "1",
        autoplay: "1",
        controls: "0",
        disablekb: "1",
        fs: "0",
        modestbranding: "1",
        rel: "0",
        playsinline: "1",
        origin: window.location.origin,
      });

      const iframeEl = document.createElement("iframe");
      iframeEl.src = `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
      iframeEl.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture");
      iframeEl.style.width = "100%";
      iframeEl.style.height = "100%";
      iframeEl.style.border = "0";
      wrapperRef.current.appendChild(iframeEl);

      playerRef.current = new YT.Player(iframeEl, {
        events: {
          onReady: (e: any) => {
            e.target.playVideo();
          },
          onStateChange: (e: any) => {
            if (e.data === YT.PlayerState.ENDED) {
              onEndedRef.current();
            }
            if (e.data === YT.PlayerState.PLAYING) {
              if (progressIntervalRef.current) window.clearInterval(progressIntervalRef.current);
              progressIntervalRef.current = window.setInterval(() => {
                const player = playerRef.current;
                if (!player?.getDuration) return;
                const duration = player.getDuration();
                const current = player.getCurrentTime();

                // Respaldo: si el reproductor llega al final pero el evento
                // ENDED no se disparó (falla puntual del canal postMessage
                // de la API), forzar el avance igual para no quedar pegado.
                if (duration > 0 && current >= duration - 0.5) {
                  if (progressIntervalRef.current) {
                    window.clearInterval(progressIntervalRef.current);
                    progressIntervalRef.current = null;
                  }
                  onEndedRef.current();
                  return;
                }

                if (duration > 0) {
                  onProgressRef.current?.((current / duration) * 100);
                }
              }, 500);
            }
          },
          onError: () => onErrorRef.current(),
        },
      });
    });

    return () => {
      destroyed = true;
      if (progressIntervalRef.current) {
        window.clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
      if (playerRef.current?.destroy) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
      // Limpiar cualquier nodo residual que YouTube haya dejado en el wrapper
      if (wrapperRef.current) {
        wrapperRef.current.innerHTML = "";
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  return <div className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full" ref={wrapperRef} />;
};

export default YouTubePlayer;
