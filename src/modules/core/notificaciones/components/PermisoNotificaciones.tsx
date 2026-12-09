import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BellAlertIcon, XMarkIcon } from '@heroicons/react/24/outline';
import Button from '../../../../shared/components/ui/Button';
import { escucharNotificacionesPush, registrarDispositivoPush } from '../push';

// días sin volver a preguntar cuando el usuario elige "Ahora no"
const DIAS_POSPUESTO = 7;
const CLAVE_POSPUESTO = 'prismar_notificaciones_pospuesto';

// cada cuánto se renueva el registro con Prismar abierto: una pestaña abierta
// por días no debe perder la ventana de actividad de 24 h del backend
const HORAS_RENOVACION = 6;

// en iPhone solo existe si Prismar está instalado como app
const soportaNotificaciones = () =>
  'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;

const estaPospuesto = () => {
  try {
    return Date.now() < Number(localStorage.getItem(CLAVE_POSPUESTO) || 0);
  } catch {
    return false;
  }
};

const PermisoNotificaciones = () => {
  const [visible, setVisible] = useState(false);
  const [permiso, setPermiso] = useState<NotificationPermission | null>(
    soportaNotificaciones() ? Notification.permission : null
  );

  // con permiso concedido: registrar al entrar, renovar mientras siga abierto
  // y escuchar las notificaciones que lleguen con la pestaña abierta
  useEffect(() => {
    if (permiso !== 'granted') return;

    registrarDispositivoPush();
    const intervalo = setInterval(registrarDispositivoPush, HORAS_RENOVACION * 60 * 60 * 1000);

    // escuchar es asíncrono: si el componente se desmonta antes de que
    // termine de conectar, se corta apenas conecte
    let desmontado = false;
    let dejarDeEscuchar = () => {};

    escucharNotificacionesPush().then((cortar) => {
      if (desmontado) cortar();
      else dejarDeEscuchar = cortar;
    });

    return () => {
      desmontado = true;
      clearInterval(intervalo);
      dejarDeEscuchar();
    };
  }, [permiso]);

  // sin respuesta todavía: mostrar el aviso. si bloqueó, el navegador no deja
  // volver a preguntar
  useEffect(() => {
    if (permiso !== 'default') return;
    if (estaPospuesto()) return;

    const timer = setTimeout(() => setVisible(true), 3000);
    return () => clearTimeout(timer);
  }, [permiso]);

  // el permiso nativo debe pedirse desde un clic del usuario:
  // si se pide solo, Chrome y Safari lo silencian o lo bloquean
  const activar = async () => {
    setVisible(false);
    setPermiso(await Notification.requestPermission());
  };

  const posponer = () => {
    try {
      const hasta = Date.now() + DIAS_POSPUESTO * 24 * 60 * 60 * 1000;
      localStorage.setItem(CLAVE_POSPUESTO, String(hasta));
    } catch {
      // sin almacenamiento disponible solo se oculta por esta sesión
    }
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.96 }}
          transition={{ duration: 0.18 }}
          className="fixed top-20 left-4 right-4 sm:left-auto sm:right-6 sm:w-[340px] z-40 rounded-2xl
                     border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800
                     shadow-2xl shadow-blue-900/10 dark:shadow-black/40 p-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-blue to-brand-violet flex items-center justify-center flex-shrink-0">
              <BellAlertIcon className="w-5 h-5 text-white" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-gray-900 dark:text-white">
                ¿Activar notificaciones?
              </p>
              <p className="text-[11.5px] text-gray-500 dark:text-gray-400 leading-relaxed mt-0.5">
                Recibe los avisos de Prismar en tu escritorio, aunque no estés viendo el sistema.
              </p>
            </div>

            <button
              onClick={posponer}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="flex justify-end gap-2 mt-3">
            <Button text="Ahora no" variant="ghost" size="sm" onClick={posponer} />
            <Button text="Activar" variant="primary" size="sm" onClick={activar} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PermisoNotificaciones;
