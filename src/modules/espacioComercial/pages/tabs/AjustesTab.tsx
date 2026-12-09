import React, { useEffect, useState } from "react";
import { ClipboardDocumentIcon, CheckIcon } from "@heroicons/react/24/outline";
import type { EspacioComercialConfig } from "../../types";
import { GetConfigApi, UpdateConfigApi } from "../../api";

const buildPublicUrl = () => `${window.location.protocol}//${window.location.host}/espacio-comercial/play`;

const AjustesTab: React.FC = () => {
  const [config, setConfig] = useState<EspacioComercialConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [frecuencia, setFrecuencia] = useState(3);
  const [activo, setActivo] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = async () => {
    setLoading(true);
    try {
      const data = await GetConfigApi();
      setConfig(data);
      setFrecuencia(data.frecuencia_ads);
      setActivo(data.activo);
    } catch (err) {
      console.error(err);
      setError("No se pudo cargar la configuración");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const handleGuardar = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await UpdateConfigApi({ frecuencia_ads: frecuencia, activo });
      setConfig(updated);
    } catch (err) {
      console.error(err);
      setError("No se pudo guardar la configuración");
    } finally {
      setSaving(false);
    }
  };

  const handleCopiar = () => {
    navigator.clipboard.writeText(buildPublicUrl());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-brand-blue animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-xl">
      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Frecuencia */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Insertar un anuncio cada
        </label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            value={frecuencia}
            onChange={(e) => setFrecuencia(Math.max(1, Number(e.target.value)))}
            className="w-24 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
          <span className="text-sm text-gray-600 dark:text-gray-400">videos musicales</span>
        </div>
      </div>

      {/* Activo */}
      <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700">
        <div>
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Pantalla pública activa
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Si la desactivas, el link público dejará de reproducir contenido.
          </p>
        </div>
        <button
          onClick={() => setActivo(!activo)}
          className={`relative w-11 h-6 rounded-full transition-colors ${
            activo ? "bg-brand-blue" : "bg-gray-300 dark:bg-gray-600"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
              activo ? "translate-x-5" : ""
            }`}
          />
        </button>
      </div>

      <button
        onClick={handleGuardar}
        disabled={saving}
        className="px-4 py-2 rounded-lg bg-gradient-to-r from-brand-blue to-brand-violet text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {saving ? "Guardando..." : "Guardar cambios"}
      </button>

      {/* Link público */}
      {config && (
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Link público de la pantalla (sin login — ábrelo en el TV/monitor)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={buildPublicUrl()}
              className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 text-sm text-gray-700 dark:text-gray-300"
            />
            <button
              onClick={handleCopiar}
              className="px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              title="Copiar link"
            >
              {copied ? (
                <CheckIcon className="w-4 h-4 text-emerald-600" />
              ) : (
                <ClipboardDocumentIcon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AjustesTab;
