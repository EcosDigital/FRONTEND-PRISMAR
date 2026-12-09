import { getApp, getApps, initializeApp } from 'firebase/app';
import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import { FIREBASE_CONFIG, FIREBASE_VAPID_KEY } from '../../../app/config';
import { BajaDispositivoPushApi, RegisterDispositivoPushApi } from './api';

const obtenerApp = () => (getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG));

// el service worker vive en public/ y no puede leer el .env, así que la
// configuración se le pasa en la URL con la que se registra
const registrarServiceWorker = async () => {
  const params = new URLSearchParams(FIREBASE_CONFIG);
  await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params}`);

  // recién registrado, el service worker todavía se está instalando y el
  // navegador rechaza la suscripción: hay que esperar a que quede activo
  return navigator.serviceWorker.ready;
};

// etiqueta legible del dispositivo, ej. "Chrome (Windows)"
const detectarNavegador = () => {
  const ua = navigator.userAgent;

  const navegador =
    /Edg\//.test(ua) ? 'Edge' :
    /OPR\//.test(ua) ? 'Opera' :
    /Firefox\//.test(ua) ? 'Firefox' :
    /Chrome\//.test(ua) ? 'Chrome' :
    /Safari\//.test(ua) ? 'Safari' : 'Otro';

  const sistema =
    /Windows/.test(ua) ? 'Windows' :
    /Android/.test(ua) ? 'Android' :
    /iPhone|iPad/.test(ua) ? 'iOS' :
    /Mac OS/.test(ua) ? 'Mac' :
    /Linux/.test(ua) ? 'Linux' : 'Otro';

  return `${navegador} (${sistema})`;
};

// genera el token de este navegador y lo registra en el backend. si ya estaba
// registrado, el backend solo renueva su fecha de actividad, que es la que
// define si el dispositivo sigue recibiendo push.
export const registrarDispositivoPush = async () => {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (!(await isSupported())) return;

  try {
    const registro = await registrarServiceWorker();

    const token = await getToken(getMessaging(obtenerApp()), {
      vapidKey: FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registro,
    });

    if (!token) return;

    await RegisterDispositivoPushApi({ token, navegador: detectarNavegador() });
  } catch (err) {
    console.error('No se pudo registrar el dispositivo para notificaciones push', err);
  }
};

// tope de espera para la baja: cerrar sesión no debe trabarse por esto
const ESPERA_MAXIMA_BAJA_MS = 3000;

// desactiva en el backend el token de este navegador. se llama antes de
// cerrar la sesión, porque el endpoint necesita la sesión activa. si falla,
// el respaldo es la ventana de 24 h: sin renovaciones, deja de recibir push.
export const darDeBajaDispositivoPush = async () => {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (!(await isSupported())) return;

  const baja = async () => {
    const registro = await navigator.serviceWorker.getRegistration('/');
    if (!registro) return;

    const token = await getToken(getMessaging(obtenerApp()), {
      vapidKey: FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registro,
    });

    if (!token) return;

    await BajaDispositivoPushApi({ token });
  };

  try {
    await Promise.race([
      baja(),
      new Promise((resolve) => setTimeout(resolve, ESPERA_MAXIMA_BAJA_MS)),
    ]);
  } catch (err) {
    console.error('No se pudo dar de baja el dispositivo de notificaciones push', err);
  }
};

// evento interno que avisa a Prismar que llegó una notificación con la
// pestaña abierta. lo escuchan el aviso en pantalla y la campanita
export const EVENTO_NOTIFICACION = 'prismar:notificacion';

export interface NotificacionRecibida {
  titulo: string;
  mensaje: string;
}

// Firebase admite un solo receptor en primer plano: registrar otro reemplaza
// al anterior. por eso hay uno solo, que reparte el aviso con un evento.
// devuelve la función para dejar de escuchar.
export const escucharNotificacionesPush = async () => {
  if (!(await isSupported())) return () => {};

  return onMessage(getMessaging(obtenerApp()), (payload) => {
    const detalle: NotificacionRecibida = {
      titulo: payload.notification?.title ?? '',
      mensaje: payload.notification?.body ?? '',
    };

    window.dispatchEvent(new CustomEvent(EVENTO_NOTIFICACION, { detail: detalle }));
  });
};
