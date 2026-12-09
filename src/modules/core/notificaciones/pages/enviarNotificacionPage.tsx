import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PaperAirplaneIcon } from "@heroicons/react/24/outline";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import { FormBuilderConfig, SelectOption } from "../../../../shared/types/formBuilder";
import { ModuleComprobantesApi } from "../../referenciales/api";
import {
  OrigenesDestinatarioApi,
  RegisterNotificacionApi,
  RolesDestinoApi,
  TiposNotificacionApi,
  UsuariosDestinoApi,
} from "../api";
import { NotificacionRequest } from "../types";

// ids de notificaciones.ref_origen_destinatario (los mismos del backend)
const ORIGEN_USUARIO = 1;
const ORIGEN_ROL = 2;
const ORIGEN_MODULO = 3;

const ETIQUETA_DESTINO: Record<number, string> = {
  [ORIGEN_USUARIO]: "Usuario",
  [ORIGEN_ROL]: "Rol",
  [ORIGEN_MODULO]: "Módulo",
};

// el select del FormBuilder solo actualiza sus opciones si la lista nueva
// trae algo: sin esta opción, una lista vacía dejaría visible la anterior
const SIN_OPCIONES: SelectOption[] = [{ value: "", label: "Sin opciones", disabled: true }];

// lo que se muestra en la confirmación antes de enviar
interface ResumenEnvio {
  destinatario: string;
  titulo: string;
}

// catálogo de tipos para el select. va fuera del componente para que sea
// siempre la misma función: el select la llama una sola vez al mostrarse
const cargarTipos = async (): Promise<SelectOption[]> => {
  const res = await TiposNotificacionApi();
  return res.data.map((tipo) => ({ value: tipo.id, label: tipo.nombre }));
};

const cargarOrigenes = async (): Promise<SelectOption[]> => {
  const res = await OrigenesDestinatarioApi();
  return res.data.map((origen) => ({ value: origen.id, label: origen.nombre }));
};

// lista del segundo selector según el tipo de destino elegido
const cargarDestinos = async (origen: number): Promise<SelectOption[]> => {
  if (origen === ORIGEN_USUARIO) {
    const res = await UsuariosDestinoApi();
    return res.data.map((u) => ({ value: u.id, label: u.nombre }));
  }

  if (origen === ORIGEN_ROL) {
    const res = await RolesDestinoApi();
    return res.data.map((r) => ({ value: r.id, label: r.nombre }));
  }

  if (origen === ORIGEN_MODULO) {
    const res = await ModuleComprobantesApi();
    return res.data.map((m: { id: number; nombre: string }) => ({ value: m.id, label: m.nombre }));
  }

  return [];
};

const EnviarNotificacionPage: React.FC = () => {
  const [origen, setOrigen] = useState<number | null>(null);
  const [destinos, setDestinos] = useState<SelectOption[]>([]);
  const { toast, showToast, hideToast } = useToast();

  // cambiar la key vuelve a montar el formulario: queda limpio para el siguiente envío
  const [formKey, setFormKey] = useState(0);

  const [confirmacion, setConfirmacion] = useState<{
    resumen: ResumenEnvio;
    responder: (confirmado: boolean) => void;
  } | null>(null);

  // abre el modal y espera la respuesta del usuario: el envío queda en
  // pausa hasta que elige Enviar o Cancelar
  const pedirConfirmacion = (resumen: ResumenEnvio) =>
    new Promise<boolean>((resolve) => setConfirmacion({ resumen, responder: resolve }));

  const responder = (confirmado: boolean) => {
    confirmacion?.responder(confirmado);
    setConfirmacion(null);
  };

  // al cambiar el tipo de destino se carga su lista. si el usuario cambia
  // rápido, la respuesta vieja se descarta para que no pise a la nueva
  useEffect(() => {
    if (!origen) return;

    let vigente = true;

    cargarDestinos(origen)
      .then((lista) => { if (vigente) setDestinos(lista); })
      .catch(() => { if (vigente) setDestinos([]); });

    return () => { vigente = false; };
  }, [origen]);

  const formConfig: FormBuilderConfig<NotificacionRequest> = useMemo(
    () => ({
      title: "Enviar Notificación",
      subtitle: "Envía un aviso a un usuario, a un rol o a quienes usan un módulo",
      rows: [
        {
          cols: 2,
          columns: [
            {
              type: "text",
              name: "titulo",
              label: "Título",
              placeholder: "Ej: Stock bajo en bodega central",
              required: "Debe escribir el título de la notificación",
              minLength: 3,
              maxLength: 200,
            },
            {
              type: "select",
              name: "id_tipo_notificacion",
              label: "Tipo",
              required: "Debe seleccionar el tipo de notificación",
              options: [],
              onLoad: cargarTipos,
            },
          ],
        },
        {
          cols: 2,
          columns: [
            {
              type: "select",
              name: "id_origen",
              label: "Enviar a",
              required: "Debe elegir a quién va dirigida",
              options: [],
              onLoad: cargarOrigenes,
              // al cambiar el tipo se limpia el destino: el id de un rol no
              // puede quedar enviado como si fuera un usuario
              onSelect: (valor, formMethods) => {
                formMethods.setValue("id_destino", "");
                setDestinos([]);
                setOrigen(Number(valor));
              },
            },
            {
              type: "select",
              name: "id_destino",
              label: origen ? ETIQUETA_DESTINO[origen] : "Destino",
              required: "Debe elegir el destino",
              options: destinos.length ? destinos : SIN_OPCIONES,
              isSearchable: true,
              disabled: (valores) => !valores.id_origen,
            },
          ],
        },
        {
          cols: 1,
          columns: [
            {
              type: "textarea",
              name: "mensaje",
              label: "Mensaje",
              required: "Debe escribir el mensaje",
              minLength: 3,
              rows: 4,
              helpText: "El aviso de escritorio muestra solo el comienzo del texto; el mensaje completo se lee en la campanita",
            },
          ],
        },
      ],
    }),
    [origen, destinos],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: NotificacionRequest) => {
        const payload: NotificacionRequest = {
          ...data,
          titulo: data.titulo.trim(),
          mensaje: data.mensaje.trim(),
        };

        // las reglas del formulario aceptan textos de solo espacios:
        // se valida con el texto ya recortado
        if (payload.titulo.length < 3 || payload.mensaje.length < 3) {
          throw new Error("El título y el mensaje deben tener al menos 3 caracteres, sin contar espacios");
        }

        const destino = destinos.find((d) => d.value === payload.id_destino)?.label ?? "";
        const destinatario = `${ETIQUETA_DESTINO[payload.id_origen] ?? "Destino"}: ${destino}`;

        const confirmado = await pedirConfirmacion({
          destinatario,
          titulo: payload.titulo,
        });

        if (!confirmado) return;

        await RegisterNotificacionApi(payload);

        // el éxito se maneja acá y no con onSuccess del FormBuilder:
        // cancelar la confirmación también termina el envío sin error
        showToast("success", "Notificación enviada", `Se envió a ${destinatario}`);
        setOrigen(null);
        setDestinos([]);
        setFormKey((k) => k + 1);
      },
    }),
    [destinos, showToast],
  );

  return (
    <>
      <FormBuilder<NotificacionRequest>
        key={formKey}
        config={formConfig}
        handlers={formHandlers}
        submitButtonText="Enviar notificación"
        createSubmitText="Enviando..."
        cancelButtonText="Limpiar"
      />

      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-center"
        duration={5000}
      />

      {/* ── Confirmación antes de enviar ── */}
      <AnimatePresence>
        {confirmacion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-blue-50 dark:bg-blue-900/20">
                <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center flex-shrink-0">
                  <PaperAirplaneIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                  Confirmar envío
                </p>
              </div>

              {/* Body */}
              <div className="px-6 py-5 space-y-3">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  La notificación llegará de inmediato y{" "}
                  <strong className="text-gray-800 dark:text-gray-200">no se puede deshacer.</strong>
                </p>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800 px-4 py-3 space-y-1">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Para</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {confirmacion.resumen.destinatario}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 pt-2">Título</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {confirmacion.resumen.titulo}
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
                <button
                  onClick={() => responder(false)}
                  className="h-9 px-4 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => responder(true)}
                  className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                >
                  <PaperAirplaneIcon className="w-4 h-4" />
                  Enviar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default EnviarNotificacionPage;
