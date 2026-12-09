import React, { useEffect, useRef } from "react";

interface AdPlayerProps {
  src: string;
  onEnded: () => void;
  onProgress?: (percent: number) => void;
}

const AdPlayer: React.FC<AdPlayerProps> = ({ src, onEnded, onProgress }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    videoRef.current?.play().catch(() => {
      /* algunos navegadores bloquean el play automático con audio; el usuario
         ya interactuó con el botón "Toca para iniciar" así que no debería pasar */
    });
  }, [src]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    onProgress?.((video.currentTime / video.duration) * 100);
  };

  return (
    <video
      ref={videoRef}
      src={src}
      className="w-full h-full object-contain bg-black"
      autoPlay
      playsInline
      onTimeUpdate={handleTimeUpdate}
      onEnded={onEnded}
      onError={onEnded}
    />
  );
};

export default AdPlayer;
