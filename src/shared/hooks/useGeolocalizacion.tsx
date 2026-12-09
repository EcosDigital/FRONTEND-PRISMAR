import { useState } from "react";

export interface GeoPosition {
  latitud: number;
  longitud: number;
  precision: number;
}

export type GeoEstado =
  | "idle"
  | "obteniendo"
  | "obtenido"
  | "denegado"
  | "error";

export const useGeolocalizacion = () => {
  const [estado, setEstado] = useState<GeoEstado>("idle");
  const [error, setError] = useState<string | null>(null);

  const obtenerPosicion = (): Promise<GeoPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const msg = "Tu navegador no soporta geolocalización.";
        setEstado("error");
        setError(msg);
        reject(new Error(msg));
        return;
      }

      setEstado("obteniendo");
      setError(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          setEstado("obtenido");
          resolve({
            latitud: position.coords.latitude,
            longitud: position.coords.longitude,
            precision: Math.round(position.coords.accuracy),
          });
        },
        (err) => {
          let msg = "No se pudo obtener tu ubicación.";
          if (err.code === err.PERMISSION_DENIED) {
            msg =
              "Permiso de ubicación denegado. Actívalo en la configuración de tu navegador.";
            setEstado("denegado");
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            msg = "Ubicación no disponible. Intenta de nuevo.";
            setEstado("error");
          } else {
            setEstado("error");
          }
          setError(msg);
          reject(new Error(msg));
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    });
  };

  return { estado, error, obtenerPosicion };
};