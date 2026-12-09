import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  MapPinIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";
import { RegistrarMarcacionApi } from "./api";
import { useGeolocalizacion } from "../../../../shared/hooks/useGeolocalizacion";

// ─── Tipos de estado de la marcación ─────────────────────────────────────────

type EstadoMarcacion = "inicial" | "cargando" | "exitoso" | "error";

// ─── Mensajes de error legibles para el usuario ───────────────────────────────

const parsearErrorBackend = (error: any): string => {
  const msg: string =
    error?.response?.data?.error ||
    error?.message ||
    "Error inesperado. Intenta de nuevo.";

  if (msg.includes("fuera del radio") || msg.includes("radio permitido")) {
    return "Estás fuera del área permitida para este punto de marcación.";
  }
  if (msg.includes("token") || msg.includes("inválido")) {
    return "El código QR no es válido o ha expirado.";
  }
  if (msg.includes("recientemente") || msg.includes("duplicad")) {
    return "Ya registraste una asistencia en este punto. Espera unos minutos.";
  }
  if (msg.includes("ubicación") || msg.includes("coordenadas")) {
    return "No se pudo verificar tu ubicación. Asegúrate de tener GPS activo.";
  }
  return msg;
};

// ─── Componente principal ─────────────────────────────────────────────────────

const MarcacionPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [estado, setEstado] = useState<EstadoMarcacion>("inicial");
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [fechaHora, setFechaHora] = useState<string | null>(null);

  const { estado: geoEstado, error: geoError, obtenerPosicion } = useGeolocalizacion();

  const handleConfirmar = async () => {
    if (!token) return;

    setEstado("cargando");
    setMensajeError(null);

    try {
      // 1. Obtener geolocalización
      const coords = await obtenerPosicion();

      // 2. Enviar marcación al backend
      const result = await RegistrarMarcacionApi({
        token,
        latitud: coords.latitud,
        longitud: coords.longitud,
        precision: coords.precision,
      });

      setFechaHora(result.fecha_hora);
      setEstado("exitoso");
    } catch (err: any) {
      // Error de geolocalización o de backend
      const mensaje =
        geoEstado === "denegado" || geoEstado === "error"
          ? geoError || "No se pudo obtener tu ubicación."
          : parsearErrorBackend(err);

      setMensajeError(mensaje);
      setEstado("error");
    }
  };

  // ─── Pantalla de éxito ──────────────────────────────────────────────────────

  if (estado === "exitoso") {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
        <div className="w-full max-w-sm text-center space-y-6">
          {/* Ícono de éxito */}
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircleSolid className="w-12 h-12 text-green-500" />
            </div>
          </div>

          {/* Mensaje */}
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              ¡Asistencia registrada!
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              Tu marcación fue confirmada correctamente.
            </p>
          </div>

          {/* Fecha y hora */}
          {fechaHora && (
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-900/20 rounded-full">
              <ClockIcon className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span className="text-sm font-medium text-green-700 dark:text-green-300">
                {new Date(fechaHora).toLocaleString("es-CO", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>
          )}

          <p className="text-xs text-gray-400 dark:text-gray-500 pt-2">
            Puedes cerrar esta ventana.
          </p>
        </div>
      </div>
    );
  }

  // ─── Pantalla principal ─────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-8">

        {/* Header */}
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <MapPinIcon className="w-8 h-8 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Registro de asistencia
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Confirma tu presencia en este punto de marcación.
            </p>
          </div>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 space-y-5">

          {/* Info de ubicación */}
          <div className="flex items-start gap-3 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl">
            <MapPinIcon className="w-5 h-5 text-indigo-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-indigo-700 dark:text-indigo-300">
              Se solicitará acceso a tu ubicación para validar que estás dentro del área permitida.
            </p>
          </div>

          {/* Mensaje de error */}
          {estado === "error" && mensajeError && (
            <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-xl">
              <ExclamationCircleIcon className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300">
                {mensajeError}
              </p>
            </div>
          )}

          {/* Botón principal */}
          <button
            type="button"
            onClick={handleConfirmar}
            disabled={estado === "cargando"}
            className={`w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl
              text-white font-semibold text-base
              transition-all duration-200
              ${
                estado === "cargando"
                  ? "bg-indigo-400 cursor-not-allowed"
                  : "bg-indigo-500 hover:bg-indigo-600 active:scale-95 shadow-md shadow-indigo-500/30"
              }`}
          >
            {estado === "cargando" ? (
              <>
                <svg
                  className="w-5 h-5 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8H4z"
                  />
                </svg>
                Registrando asistencia...
              </>
            ) : (
              <>
                <CheckCircleIcon className="w-5 h-5" />
                {estado === "error" ? "Intentar de nuevo" : "Confirmar asistencia"}
              </>
            )}
          </button>

          {/* Token truncado — referencia visual */}
          {token && (
            <p className="text-center text-xs text-gray-400 dark:text-gray-500 font-mono">
              {token.substring(0, 8)}…
            </p>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 dark:text-gray-500">
          Prismar ERP · Control de Asistencia
        </p>
      </div>
    </div>
  );
};

export default MarcacionPage;