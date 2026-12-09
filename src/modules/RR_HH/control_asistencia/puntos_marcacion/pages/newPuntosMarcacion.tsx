import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { MapPinIcon } from "@heroicons/react/24/outline";
import { list } from "../../../../../shared/types/index.ts";

import Toast, { useToast } from "../../../../../shared/components/common/toast.tsx";
import { FormBuilderConfig } from "../../../../../shared/types/formBuilder.ts";
import { PuntoMarcacionRequest } from "../type.ts";
import { FormBuilder } from "../../../../../shared/components/form/FormBuilder.tsx";
import {
  GetPuntoMarcacionByIDApi,
  RegisterPuntoMarcacionApi,
  TiposPuntoMarcacionApi,
  UpdatePuntoMarcacionApi,
} from "../api.ts";

const NewPuntoMarcacionPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [tiposPunto, setTiposPunto] = useState<list[]>([]);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoCoords, setGeoCoords] = useState<{ lat: string; lng: string } | null>(null);
  const [geoAccuracy, setGeoAccuracy] = useState<number | null>(null);
  const { toast, showToast, hideToast } = useToast();

  // ─── Geolocalización ───────────────────────────────────────────────────────

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError("Tu navegador no soporta geolocalización.");
      return;
    }

    setGeoLoading(true);
    setGeoError(null);
    setGeoAccuracy(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const accuracy = Math.round(position.coords.accuracy);
        setGeoCoords({
          lat: String(position.coords.latitude),
          lng: String(position.coords.longitude),
        });
        setGeoAccuracy(accuracy);
        setGeoLoading(false);
      },
      (error) => {
        setGeoLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setGeoError("Permiso de ubicación denegado. Puedes ingresar las coordenadas manualmente.");
            break;
          case error.POSITION_UNAVAILABLE:
            setGeoError("No se pudo obtener la ubicación. Intenta de nuevo o ingresa las coordenadas manualmente.");
            break;
          default:
            setGeoError("Error al obtener la ubicación. Ingresa las coordenadas manualmente.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // ─── Configuración del formulario ──────────────────────────────────────────

  const formConfig: FormBuilderConfig<PuntoMarcacionRequest> = useMemo(
    () => ({
      title: "Punto de Marcación",
      subtitle: "Configure el punto de registro de asistencia QR",
      defaultValues: {
        latitud: geoCoords?.lat ?? "",
        longitud: geoCoords?.lng ?? "",
        radio_metros: 80,
        activo: true,
      },
      tabs: [
        {
          id: "general",
          label: "General",
          description: "Información principal del punto de marcación",
          rows: [
            {
              cols: 2,
              columns: [
                {
                  type: "select",
                  name: "id_tipo_punto",
                  label: "Tipo de Punto",
                  required: "Debes seleccionar un tipo de punto",
                  options: tiposPunto,
                },
                {
                  type: "text",
                  name: "nombre",
                  label: "Nombre",
                  required: "Debe proporcionar un nombre",
                  placeholder: "Entrada Principal",
                },
              ],
            },
            {
              cols: 1,
              columns: [
                {
                  type: "text",
                  name: "descripcion",
                  label: "Descripción",
                  placeholder: "Descripción opcional del punto de marcación",
                },
              ],
            },
            {
              cols: 3,
              columns: [
                {
                  type: "text",
                  name: "latitud",
                  label: "Latitud",
                  placeholder: "Ej: 6.2518400",
                },
                {
                  type: "text",
                  name: "longitud",
                  label: "Longitud",
                  placeholder: "Ej: -75.5635900",
                },
                {
                  type: "number",
                  name: "radio_metros",
                  label: "Radio (metros)",
                  placeholder: "80",
                },
              ],
            },
            {
              cols: 2,
              columns: [
                {
                  type: "switch",
                  name: "activo",
                  label: "Estado",
                },
              ],
            },
          ],
        },
      ],
    }),
    [tiposPunto, geoCoords],
  );

  // ─── Handlers del formulario ───────────────────────────────────────────────

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        try {
          const latitud = parseFloat(data.latitud);
          const longitud = parseFloat(data.longitud);

          if (isNaN(latitud) || isNaN(longitud) || latitud === 0 || longitud === 0) {
            showToast(
              "error",
              "Coordenadas requeridas",
              "Usa el botón 'Usar ubicación actual' para capturar las coordenadas del punto, o ingrésalas manualmente.",
            );
            throw new Error("coordenadas inválidas");
          }

          const payload: PuntoMarcacionRequest = {
            ...data,
            id_tipo_punto: Number(data.id_tipo_punto),
            latitud,
            longitud,
            radio_metros: Number(data.radio_metros ?? 80),
            activo: data.activo ?? true,
          };

          if (isEditMode && id) {
            await UpdatePuntoMarcacionApi(parseInt(id), payload);
          } else {
            await RegisterPuntoMarcacionApi(payload);
          }
        } catch (error: any) {
          const errorMsg =
            error.response?.data?.error ||
            error.response?.data?.detalle ||
            error.message ||
            "Error al procesar la solicitud";
          showToast("error", "¡Error!", errorMsg);
          throw error;
        }
      },

      onLoadData: async (id: string | number) => {
        try {
          const data = await GetPuntoMarcacionByIDApi(parseInt(id.toString()));
          return data;
        } catch (error) {
          throw error;
        }
      },
    }),
    [id],
  );

  // ─── Carga de refs ─────────────────────────────────────────────────────────

  const fetchTiposPunto = async () => {
    try {
      const res = await TiposPuntoMarcacionApi();
      if (Array.isArray(res?.data)) {
        setTiposPunto(
          res.data.map((item: any) => ({
            value: item.id,
            label: item.nombre,
          })),
        );
      }
    } catch {
      setTiposPunto([]);
    }
  };

  useEffect(() => {
    fetchTiposPunto();
  }, []);

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Botón de geolocalización */}
      <div className="mb-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={geoLoading}
          className="inline-flex items-center gap-2 self-start px-4 py-2 rounded-lg
            bg-indigo-500 hover:bg-indigo-600 border border-indigo-600
            text-white text-sm font-medium
            transition-colors duration-200
            disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <MapPinIcon className="w-4 h-4" />
          {geoLoading ? "Obteniendo ubicación…" : "Usar ubicación actual"}
        </button>

        {/* Coordenadas capturadas + indicador de precisión */}
        {geoCoords && !geoError && (
          <div className="flex flex-col gap-1">
            <p className="text-sm text-green-600 dark:text-green-400">
              ✓ Ubicación capturada: {geoCoords.lat}, {geoCoords.lng}
            </p>

            {geoAccuracy !== null && geoAccuracy > 50 && (
              <p className="text-sm text-amber-600 dark:text-amber-400">
                ⚠ Precisión baja: ~{geoAccuracy} metros — se recomienda usar un celular con GPS
                activo para obtener coordenadas exactas. Coordenadas imprecisas causarán
                fallos en la validación de asistencia.
              </p>
            )}

            {geoAccuracy !== null && geoAccuracy <= 50 && (
              <p className="text-xs text-gray-400 dark:text-gray-500">
                Precisión GPS: ~{geoAccuracy} metros ✓
              </p>
            )}
          </div>
        )}

        {geoError && (
          <p className="text-sm text-amber-600 dark:text-amber-400">
            {geoError}
          </p>
        )}
      </div>

      {/* La key fuerza remount del FormBuilder cuando llegan las coords */}
      <FormBuilder<PuntoMarcacionRequest>
        key={geoCoords ? `geo-${geoCoords.lat}-${geoCoords.lng}` : "no-geo"}
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/RRHH/search-puntos-marcacion"
        successMessages={{
          create: "Punto de marcación registrado exitosamente",
          update: "Punto de marcación actualizado exitosamente",
        }}
      />

      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={5000}
      />
    </>
  );
};

export default NewPuntoMarcacionPage;