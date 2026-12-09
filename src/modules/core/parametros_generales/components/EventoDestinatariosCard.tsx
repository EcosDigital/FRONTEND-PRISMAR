import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { BellAlertIcon, TrashIcon, UserGroupIcon, UsersIcon } from "@heroicons/react/24/outline";
import { SelectFieldRenderer } from "../../../../shared/components/form/fieldRenderers/SelectFieldRenderer";
import { ToastType } from "../../../../shared/components/common/toast";
import { SelectFieldConfig, SelectOption } from "../../../../shared/types/formBuilder";
import { DestinatariosEventoApi, SaveDestinatariosEventoApi } from "../../notificaciones/api";
import { EventoNotificacion, UsuarioDestinoDetalle } from "../../notificaciones/types";

// el select solo cambia sus opciones si la lista nueva trae algo: sin este
// centinela, una lista vacía dejaría visible la anterior
const SIN_OPCIONES: SelectOption[] = [{ value: "", label: "Sin opciones", disabled: true }];

// por rol le llega a todos los usuarios de ese rol; por usuarios, solo a las
// personas elegidas
type Modo = "rol" | "usuarios";

// valores de los selectores de la tarjeta. quedan vacíos con "" y guardan el
// id como número cuando se elige una opción
interface CamposTarjeta {
  rol: number | "";
  rol_filtro: number | "";
  usuario: number | "";
}

interface EventoDestinatariosCardProps {
  evento: EventoNotificacion;
  usuarios: UsuarioDestinoDetalle[];
  roles: SelectOption[];
  avisar: (type: ToastType, title: string, message: string) => void;
}

const EventoDestinatariosCard: React.FC<EventoDestinatariosCardProps> = ({
  evento,
  usuarios,
  roles,
  avisar,
}) => {
  const formMethods = useForm<CamposTarjeta>({
    defaultValues: { rol: "", rol_filtro: "", usuario: "" },
  });
  const { register, setValue, getValues } = formMethods;

  const [modo, setModo] = useState<Modo>("rol");
  const [rolFiltro, setRolFiltro] = useState<number | null>(null);
  const [seleccionados, setSeleccionados] = useState<UsuarioDestinoDetalle[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  // lo que ya está configurado en la sede define en qué modo abre la tarjeta
  useEffect(() => {
    let vigente = true;

    DestinatariosEventoApi(evento.codigo)
      .then((res) => {
        if (!vigente) return;

        if (res.data.roles.length > 0) {
          setModo("rol");
          setValue("rol", res.data.roles[0]);
          return;
        }

        if (res.data.usuarios.length > 0) {
          setModo("usuarios");
          setSeleccionados(usuarios.filter((u) => res.data.usuarios.includes(u.id)));
        }
      })
      .catch((error) => {
        if (vigente) {
          avisar("error", "Error", error.response?.data?.error || `No se pudieron cargar los destinatarios de "${evento.nombre}"`);
        }
      })
      .finally(() => { if (vigente) setCargando(false); });

    return () => { vigente = false; };
  }, [evento.codigo, evento.nombre, usuarios, setValue, avisar]);

  // usuarios del rol elegido que todavía no están en la tabla
  const opcionesUsuarios = useMemo(() => {
    if (!rolFiltro) return [];

    return usuarios
      .filter((u) => u.id_rol === rolFiltro && !seleccionados.some((s) => s.id === u.id))
      .map((u) => ({ value: u.id, label: `${u.nombre} (${u.email})` }));
  }, [usuarios, rolFiltro, seleccionados]);

  const agregarUsuario = (id: number) => {
    const usuario = usuarios.find((u) => u.id === id);
    if (!usuario) return;

    setSeleccionados((lista) => (lista.some((s) => s.id === id) ? lista : [...lista, usuario]));
  };

  const quitarUsuario = (id: number) =>
    setSeleccionados((lista) => lista.filter((s) => s.id !== id));

  // lo que se guarda reemplaza lo anterior: se envía solo lo del modo elegido
  const guardar = async () => {
    const idRol = Number(getValues("rol"));

    if (modo === "rol" && !idRol) {
      avisar("warning", "Falta el rol", "Elige el rol que recibe el aviso");
      return;
    }

    setGuardando(true);

    try {
      await SaveDestinatariosEventoApi(evento.codigo, {
        usuarios: modo === "usuarios" ? seleccionados.map((s) => s.id) : [],
        roles: modo === "rol" ? [idRol] : [],
      });

      const vacio = modo === "usuarios" && seleccionados.length === 0;

      avisar(
        "success",
        "¡Listo!",
        vacio
          ? `"${evento.nombre}" quedó sin destinatarios`
          : `Se guardaron los destinatarios de "${evento.nombre}"`,
      );
    } catch (error: any) {
      avisar("error", "Error", error.response?.data?.error || "No se pudieron guardar los destinatarios");
    } finally {
      setGuardando(false);
    }
  };

  const campoRol: SelectFieldConfig = {
    type: "select",
    name: "rol",
    label: "Rol que recibe el aviso",
    options: roles.length ? roles : SIN_OPCIONES,
    isSearchable: true,
    helpText: "Le llega a todos los usuarios de ese rol, incluidos los que se creen después",
  };

  const campoRolFiltro: SelectFieldConfig = {
    type: "select",
    name: "rol_filtro",
    label: "Rol",
    options: roles.length ? roles : SIN_OPCIONES,
    isSearchable: true,
    helpText: "Elige el rol para ver sus usuarios",
    // al cambiar el rol se limpia el usuario a medio elegir
    onSelect: (valor) => {
      setRolFiltro(Number(valor));
      setValue("usuario", "");
    },
  };

  const campoUsuario: SelectFieldConfig = {
    type: "select",
    name: "usuario",
    label: "Agregar usuario",
    options: opcionesUsuarios.length ? opcionesUsuarios : SIN_OPCIONES,
    isSearchable: true,
    disabled: !rolFiltro,
    // el elegido pasa a la tabla y el selector queda listo para el siguiente
    onSelect: (valor, metodos) => {
      agregarUsuario(Number(valor));
      metodos.setValue("usuario", "");
    },
  };

  const opcionesModo: { id: Modo; titulo: string; detalle: string; Icono: typeof UserGroupIcon }[] = [
    {
      id: "rol",
      titulo: "Aplicar por rol",
      detalle: "Le llega a todos los usuarios del rol",
      Icono: UserGroupIcon,
    },
    {
      id: "usuarios",
      titulo: "Elegir usuarios",
      detalle: "Le llega solo a las personas que elijas",
      Icono: UsersIcon,
    },
  ];

  return (
    <div className="rounded-xl border-2 border-gray-200 dark:border-gray-700 p-5 space-y-5">
      {/* Encabezado del evento */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center flex-shrink-0">
            <BellAlertIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{evento.nombre}</p>
            {evento.descripcion && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{evento.descripcion}</p>
            )}
          </div>
        </div>
        <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 flex-shrink-0">
          {evento.tipo}
        </span>
      </div>

      {cargando ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">Cargando destinatarios...</p>
      ) : (
        <>
          {/* Modo: por rol o por usuarios */}
          <div className="grid sm:grid-cols-2 gap-3">
            {opcionesModo.map(({ id, titulo, detalle, Icono }) => (
              <button
                key={id}
                type="button"
                onClick={() => !guardando && setModo(id)}
                className={`flex items-start gap-3 p-4 rounded-lg border-2 text-left transition-colors ${
                  modo === id
                    ? "border-blue-500 dark:border-blue-400 bg-blue-50 dark:bg-blue-900/20"
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                }`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                    modo === id ? "border-blue-600 dark:border-blue-400" : "border-gray-400 dark:border-gray-500"
                  }`}
                >
                  {modo === id && <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" />}
                </span>
                <Icono className={`w-5 h-5 flex-shrink-0 ${modo === id ? "text-blue-600 dark:text-blue-400" : "text-gray-400"}`} />
                <span>
                  <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">{titulo}</span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">{detalle}</span>
                </span>
              </button>
            ))}
          </div>

          {/* Modo por rol */}
          {modo === "rol" && (
            <div className="md:w-1/2">
              <SelectFieldRenderer
                config={campoRol}
                register={register}
                isSubmitting={guardando}
                formMethods={formMethods}
              />
            </div>
          )}

          {/* Modo por usuarios */}
          {modo === "usuarios" && (
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-5">
                <SelectFieldRenderer
                  config={campoRolFiltro}
                  register={register}
                  isSubmitting={guardando}
                  formMethods={formMethods}
                />
                <SelectFieldRenderer
                  config={campoUsuario}
                  register={register}
                  isSubmitting={guardando}
                  formMethods={formMethods}
                />
              </div>

              {seleccionados.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Todavía no has agregado usuarios. Elige un rol y luego a las personas.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border-2 border-gray-200 dark:border-gray-700">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-900/50">
                      <tr>
                        <th className="px-4 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Usuario</th>
                        <th className="px-4 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Correo</th>
                        <th className="px-4 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Rol</th>
                        <th className="px-4 py-2 w-12" />
                      </tr>
                    </thead>
                    <tbody>
                      {seleccionados.map((u) => (
                        <tr key={u.id} className="border-t border-gray-200 dark:border-gray-700">
                          <td className="px-4 py-2 text-gray-900 dark:text-gray-100">{u.nombre}</td>
                          <td className="px-4 py-2 text-gray-600 dark:text-gray-400">{u.email}</td>
                          <td className="px-4 py-2 text-gray-600 dark:text-gray-400">{u.rol}</td>
                          <td className="px-4 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => quitarUsuario(u.id)}
                              disabled={guardando}
                              className="text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50"
                              aria-label={`Quitar a ${u.nombre}`}
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Guardar */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {modo === "rol"
                ? "Se guarda el rol elegido"
                : `${seleccionados.length} usuario(s) seleccionado(s)`}
            </p>
            <button
              type="button"
              onClick={guardar}
              disabled={guardando}
              className="h-9 px-5 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {guardando ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default EventoDestinatariosCard;
