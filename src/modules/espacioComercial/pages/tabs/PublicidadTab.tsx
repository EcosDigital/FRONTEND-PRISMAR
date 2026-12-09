import React, { useEffect, useRef, useState } from "react";
import { CloudArrowUpIcon, TrashIcon, FilmIcon } from "@heroicons/react/24/outline";
import type { AdVideo } from "../../types";
import { ListAdsApi, UploadAdApi, DeleteAdApi } from "../../api";

const MAX_SIZE_MB = 350;
const ALLOWED_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

const formatSize = (bytes: number) => {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
};

const PublicidadTab: React.FC = () => {
  const [ads, setAds] = useState<AdVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const cargar = async () => {
    setLoading(true);
    try {
      const data = await ListAdsApi();
      setAds(data);
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar los videos publicitarios");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const handleFile = async (file: File) => {
    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Solo se permiten videos MP4, WebM o MOV");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`El video no debe superar ${MAX_SIZE_MB}MB`);
      return;
    }
    if (ads.length >= 5) {
      setError("Ya tienes el máximo de 5 videos publicitarios. Elimina uno para subir otro.");
      return;
    }

    const nombre = file.name.replace(/\.[^/.]+$/, "");

    setUploading(true);
    setProgress(0);
    try {
      await UploadAdApi(file, nombre, ads.length, setProgress);
      await cargar();
    } catch (err) {
      console.error(err);
      setError("No se pudo subir el video");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleEliminar = async (id: number) => {
    if (!confirm("¿Eliminar este video publicitario?")) return;
    try {
      await DeleteAdApi(id);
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

      <p className="text-sm text-gray-500 dark:text-gray-400">
        Sube de 3 a 5 videos publicitarios de tu negocio. Se reproducirán en orden rotativo
        cada cierta cantidad de videos musicales (configurable en la pestaña Ajustes).
      </p>

      {/* Zona de carga */}
      <label
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg transition-colors ${
          uploading || ads.length >= 5
            ? "opacity-50 cursor-not-allowed"
            : "cursor-pointer"
        } ${
          isDragging
            ? "border-blue-500 bg-blue-50 dark:bg-blue-950/20"
            : "border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600"
        }`}
      >
        {uploading ? (
          <div className="w-2/3 text-center">
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
              Subiendo... {progress}%
            </p>
            <div className="w-full h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
              <div
                className="h-full bg-brand-blue transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <CloudArrowUpIcon className="w-8 h-8 mb-1.5 text-gray-400" />
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {ads.length >= 5 ? "Máximo de 5 videos alcanzado" : "Arrastra un video o haz clic para subir"}
            </span>
            <span className="text-[11px] text-gray-400 mt-0.5">
              MP4, WebM, MOV (máx. {MAX_SIZE_MB}MB)
            </span>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          className="hidden"
          disabled={uploading || ads.length >= 5}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />
      </label>

      {loading ? (
        <div className="flex justify-center py-6">
          <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-brand-blue animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ads.map((ad, idx) => (
            <div
              key={ad.id}
              className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden"
            >
              <video src={ad.url} className="w-full h-32 object-cover bg-black" muted />
              <div className="p-2.5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                    {idx + 1}. {ad.nombre}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5">
                    <FilmIcon className="w-3 h-3" />
                    {formatSize(ad.tamano_bytes)}
                  </p>
                </div>
                <button
                  onClick={() => handleEliminar(ad.id)}
                  className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PublicidadTab;
