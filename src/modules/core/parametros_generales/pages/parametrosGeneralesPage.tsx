import { useEffect, useState } from "react";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import { SelectOption } from "../../../../shared/types/formBuilder";
import { EventosNotificacionApi, RolesDestinoApi, UsuariosDestinoDetalleApi } from "../../notificaciones/api";
import { ModuloEventos, UsuarioDestinoDetalle } from "../../notificaciones/types";
import EventoDestinatariosCard from "../components/EventoDestinatariosCard";

// parámetros de la sede con la que se inició sesión: una pestaña por cada
// módulo contratado que tenga eventos configurables
const ParametrosGeneralesPage: React.FC = () => {
  const [modulos, setModulos] = useState<ModuloEventos[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioDestinoDetalle[]>([]);
  const [roles, setRoles] = useState<SelectOption[]>([]);
  const [tabActiva, setTabActiva] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const { toast, showToast, hideToast } = useToast();

  // los eventos (el backend los sincroniza con el catálogo al consultarlos) y
  // las opciones de los selectores se cargan una sola vez para toda la página
  useEffect(() => {
    let vigente = true;

    Promise.all([EventosNotificacionApi(), UsuariosDestinoDetalleApi(), RolesDestinoApi()])
      .then(([eventos, listaUsuarios, listaRoles]) => {
        if (!vigente) return;
        setModulos(eventos.data);
        setUsuarios(listaUsuarios.data);
        setRoles(listaRoles.data.map((r) => ({ value: r.id, label: r.nombre })));
        setTabActiva(eventos.data[0]?.id_modulo ?? null);
      })
      .catch((error) => {
        if (vigente) {
          showToast("error", "Error", error.response?.data?.error || "No se pudieron cargar los parámetros generales");
        }
      })
      .finally(() => { if (vigente) setCargando(false); });

    return () => { vigente = false; };
  }, [showToast]);

  const moduloActivo = modulos.find((m) => m.id_modulo === tabActiva);

  return (
    <>
      <div className="w-full max-w-7xl mx-auto px-4">
        <div className="bg-white dark:bg-gray-800/90 p-6 space-y-6">
          {/* Header */}
          <div className="border-b-2 border-gray-200 dark:border-gray-700 pb-4">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Parámetros generales
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 font-medium">
              Configuración de la sede con la que iniciaste sesión
            </p>
          </div>

          {cargando ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Cargando parámetros...</p>
          ) : modulos.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              No hay parámetros disponibles para los módulos contratados.
            </p>
          ) : (
            <div className="space-y-4">
              {/* Pestañas: una por módulo */}
              <div className="flex gap-2 border-b-2 border-gray-200 dark:border-gray-700">
                {modulos.map((m) => (
                  <button
                    key={m.id_modulo}
                    type="button"
                    onClick={() => setTabActiva(m.id_modulo)}
                    className={`px-4 py-3 text-sm font-medium border-b-2 -mb-0.5 transition-colors ${
                      m.id_modulo === tabActiva
                        ? "border-blue-600 dark:border-blue-400 text-blue-700 dark:text-blue-300 font-bold"
                        : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                    }`}
                  >
                    {m.nombre}
                  </button>
                ))}
              </div>

              {/* Eventos del módulo activo */}
              <div className="space-y-4">
                {moduloActivo?.eventos.map((evento) => (
                  <EventoDestinatariosCard
                    key={evento.codigo}
                    evento={evento}
                    usuarios={usuarios}
                    roles={roles}
                    avisar={showToast}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-center"
        duration={5000}
      />
    </>
  );
};

export default ParametrosGeneralesPage;
