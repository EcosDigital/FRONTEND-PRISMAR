import React, { useCallback, useEffect, useState } from 'react';
import { Popover, Transition } from '@headlessui/react';
import { BellIcon } from '@heroicons/react/24/outline';
import { MarcarLeidaApi, MarcarLeidasTodasApi, NotificacionesUsuarioApi } from '../api';
import { EVENTO_NOTIFICACION } from '../push';
import { NotificacionUsuario } from '../types';

// color del punto según el tipo (nombres de notificaciones.ref_tipo_notificacion)
const COLOR_TIPO: Record<string, string> = {
  Informativa: 'bg-blue-500',
  Alerta: 'bg-yellow-500',
  Urgente: 'bg-red-500',
};

// "hace 5 min", "hace 3 h" o la fecha si pasó más de un día. created_at llega
// como texto de Postgres con microsegundos, que no todos los navegadores
// saben leer: se toman solo fecha y hora
const tiempoRelativo = (fecha: string) => {
  const creada = new Date(fecha.slice(0, 19).replace(' ', 'T'));
  const minutos = Math.floor((Date.now() - creada.getTime()) / 60000);

  if (minutos < 1) return 'ahora';
  if (minutos < 60) return `hace ${minutos} min`;
  if (minutos < 24 * 60) return `hace ${Math.floor(minutos / 60)} h`;
  return creada.toLocaleDateString('es-CO');
};

const CampanaNotificaciones = () => {
  const [notificaciones, setNotificaciones] = useState<NotificacionUsuario[]>([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const res = await NotificacionesUsuarioApi();
      setNotificaciones(res.data.data);
      setNoLeidas(res.data.no_leidas);
    } catch (err) {
      console.error('No se pudo consultar el historial de notificaciones', err);
    } finally {
      setCargando(false);
    }
  }, []);

  const [expandida, setExpandida] = useState<number | null>(null);

  // se marca en pantalla al instante y después se avisa al backend. si el
  // backend falla, se recarga para no mostrar un estado que no es real
  const abrir = async (n: NotificacionUsuario) => {
    setExpandida((actual) => (actual === n.id ? null : n.id));

    if (n.leido) return;

    setNotificaciones((lista) => lista.map((x) => (x.id === n.id ? { ...x, leido: true } : x)));
    setNoLeidas((total) => Math.max(total - 1, 0));

    try {
      await MarcarLeidaApi(n.id);
    } catch (err) {
      console.error('No se pudo marcar la notificación como leída', err);
      cargar();
    }
  };

  // el backend marca todas las pendientes de la sede, no solo las visibles
  const marcarTodas = async () => {
    setNotificaciones((lista) => lista.map((x) => ({ ...x, leido: true })));
    setNoLeidas(0);

    try {
      await MarcarLeidasTodasApi();
    } catch (err) {
      console.error('No se pudieron marcar las notificaciones como leídas', err);
      cargar();
    }
  };

  useEffect(() => {
    cargar();

    // llegó un push con la pestaña abierta
    window.addEventListener(EVENTO_NOTIFICACION, cargar);

    // al volver a la pestaña: los push que llegaron con Prismar en segundo
    // plano los mostró el sistema operativo sin avisarle a la página
    const alVolver = () => {
      if (document.visibilityState === 'visible') cargar();
    };
    document.addEventListener('visibilitychange', alVolver);

    return () => {
      window.removeEventListener(EVENTO_NOTIFICACION, cargar);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [cargar]);

  return (
    <Popover className="relative">
      <Popover.Button
        onClick={cargar}
        className="relative p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors focus:outline-none"
        aria-label="Notificaciones"
      >
        <BellIcon className="w-5 h-5" />
        {noLeidas > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-gradient-to-br from-brand-blue to-brand-violet text-white text-[10px] font-semibold leading-4 text-center">
            {noLeidas > 9 ? '9+' : noLeidas}
          </span>
        )}
      </Popover.Button>

      <Transition
        as={React.Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <Popover.Panel
          className="fixed sm:absolute left-4 right-4 top-16 sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96
                     origin-top-right bg-white dark:bg-gray-800 rounded-lg shadow-lg
                     border border-gray-200 dark:border-gray-700 focus:outline-none z-50"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Notificaciones</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {noLeidas > 0 ? `${noLeidas} sin leer` : 'Todo al día'}
              </p>
            </div>

            {noLeidas > 0 && (
              <button
                onClick={marcarTodas}
                className="text-xs font-medium text-brand-blue hover:underline flex-shrink-0"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notificaciones.length === 0 ? (
              <p className="px-4 py-8 text-sm text-center text-gray-500 dark:text-gray-400">
                {cargando ? 'Cargando…' : 'No tienes notificaciones'}
              </p>
            ) : (
              notificaciones.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  onClick={() => abrir(n)}
                  className={`w-full text-left flex gap-3 px-4 py-3 border-b last:border-b-0 border-gray-100 dark:border-gray-700/60
                              hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors
                              ${n.leido ? '' : 'bg-blue-50/60 dark:bg-blue-950/20'}`}
                >
                  <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${COLOR_TIPO[n.tipo] ?? 'bg-blue-500'}`} />

                  <div className="flex-1 min-w-0">
                    <p className={`text-sm text-gray-900 dark:text-gray-100 ${n.leido ? 'font-normal' : 'font-semibold'}`}>
                      {n.titulo}
                    </p>
                    <p className={`text-xs text-gray-600 dark:text-gray-400 mt-0.5 ${expandida === n.id ? 'whitespace-pre-line' : 'line-clamp-2'}`}>
                      {n.mensaje}
                    </p>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
                      {n.modulo ? `${n.modulo} · ` : ''}{tiempoRelativo(n.created_at)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </Popover.Panel>
      </Transition>
    </Popover>
  );
};

export default CampanaNotificaciones;
