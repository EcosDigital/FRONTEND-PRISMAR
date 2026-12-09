import { useEffect, useState } from "react";
import { CheckCircleIcon, ExclamationCircleIcon } from "@heroicons/react/24/outline";

import Toast, { useToast } from "../../../../shared/components/common/toast.tsx";
import { SaveSedeHorarioApi, SedeHorariosApi } from "../api";
import { SedeHorarioResponse } from "../types";

const DIAS = [
  { value: 0, label: "Domingo" },
  { value: 1, label: "Lunes" },
  { value: 2, label: "Martes" },
  { value: 3, label: "Miércoles" },
  { value: 4, label: "Jueves" },
  { value: 5, label: "Viernes" },
  { value: 6, label: "Sábado" },
];

interface DiaState {
  abierto: boolean;
  hora_apertura: string;
  hora_cierre: string;
  saving: boolean;
}

const emptyDia = (): DiaState => ({
  abierto: false,
  hora_apertura: "",
  hora_cierre: "",
  saving: false,
});

interface SedeHorariosPanelProps {
  idSede?: number;
}

const SedeHorariosPanel: React.FC<SedeHorariosPanelProps> = ({ idSede }) => {
  const [dias, setDias] = useState<Record<number, DiaState>>(() => {
    const initial: Record<number, DiaState> = {};
    DIAS.forEach((d) => (initial[d.value] = emptyDia()));
    return initial;
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast, showToast, hideToast } = useToast();

  useEffect(() => {
    if (!idSede) return;

    const fetchHorarios = async () => {
      try {
        setIsLoading(true);
        const data: SedeHorarioResponse[] = await SedeHorariosApi(idSede);

        setDias((prev) => {
          const next = { ...prev };
          data.forEach((h) => {
            next[h.dia_semana] = {
              abierto: h.abierto,
              hora_apertura: h.hora_apertura || "",
              hora_cierre: h.hora_cierre || "",
              saving: false,
            };
          });
          return next;
        });
      } catch {
        showToast("error", "Error", "No se pudieron cargar los horarios");
      } finally {
        setIsLoading(false);
      }
    };

    fetchHorarios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idSede]);

  const updateDia = (dia: number, patch: Partial<DiaState>) => {
    setDias((prev) => ({ ...prev, [dia]: { ...prev[dia], ...patch } }));
  };

  const handleGuardar = async (dia: number) => {
    if (!idSede) return;

    const estado = dias[dia];

    // hora_cierre < hora_apertura es válido: significa que cruza medianoche
    // (ej. abre 5pm, cierra 2am del día siguiente).
    if (estado.abierto && (!estado.hora_apertura || !estado.hora_cierre)) {
      showToast("error", "Faltan datos", "Ingresa hora de apertura y de cierre");
      return;
    }

    updateDia(dia, { saving: true });

    try {
      await SaveSedeHorarioApi(idSede, dia, {
        abierto: estado.abierto,
        hora_apertura: estado.abierto ? estado.hora_apertura : null,
        hora_cierre: estado.abierto ? estado.hora_cierre : null,
      });
      showToast("success", "Guardado", `Horario de ${DIAS.find((d) => d.value === dia)?.label} actualizado`);
    } catch (error: any) {
      const msg = error.response?.data?.error || "No se pudo guardar el horario";
      showToast("error", "Error", msg);
    } finally {
      updateDia(dia, { saving: false });
    }
  };

  if (!idSede) {
    return (
      <div className="py-10 flex flex-col items-center gap-2 text-gray-400 dark:text-gray-500">
        <ExclamationCircleIcon className="w-8 h-8" />
        <p className="text-sm">Guarda la sede primero para poder configurar sus horarios</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={4000}
      />

      {isLoading ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">Cargando horarios...</p>
      ) : (
        DIAS.map((d) => {
          const estado = dias[d.value];
          return (
            <div
              key={d.value}
              className="flex flex-wrap items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50"
            >
              <div className="w-28 flex-shrink-0 font-medium text-sm text-gray-700 dark:text-gray-200">
                {d.label}
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 flex-shrink-0">
                <input
                  type="checkbox"
                  checked={estado.abierto}
                  onChange={(e) => updateDia(d.value, { abierto: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-300 dark:border-gray-700 text-blue-600 focus:ring-blue-500"
                />
                Abierto
              </label>

              <input
                type="time"
                value={estado.hora_apertura}
                disabled={!estado.abierto}
                onChange={(e) => updateDia(d.value, { hora_apertura: e.target.value })}
                className="h-9 px-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 disabled:opacity-40"
              />
              <span className="text-gray-400 text-sm">a</span>
              <input
                type="time"
                value={estado.hora_cierre}
                disabled={!estado.abierto}
                onChange={(e) => updateDia(d.value, { hora_cierre: e.target.value })}
                className="h-9 px-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 disabled:opacity-40"
              />

              <button
                type="button"
                onClick={() => handleGuardar(d.value)}
                disabled={estado.saving}
                className="ml-auto flex items-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 transition-colors"
              >
                {estado.saving ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <CheckCircleIcon className="w-3.5 h-3.5" />
                )}
                Guardar
              </button>
            </div>
          );
        })
      )}
    </div>
  );
};

export default SedeHorariosPanel;
