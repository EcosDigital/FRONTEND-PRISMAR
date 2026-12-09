// Service worker de notificaciones push (Firebase Cloud Messaging).
//
// Vite no procesa la carpeta public/, así que este archivo no puede leer el
// .env: la configuración le llega por la URL con la que se registra
// (?apiKey=...&projectId=...), armada desde src/app/config.ts.
//
// La versión de los scripts debe coincidir con la de "firebase" en package.json.

importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js')

const params = new URL(self.location.href).searchParams

firebase.initializeApp({
  apiKey: params.get('apiKey'),
  authDomain: params.get('authDomain'),
  projectId: params.get('projectId'),
  messagingSenderId: params.get('messagingSenderId'),
  appId: params.get('appId'),
})

// al hacer clic: ir al enlace que envía el backend, o si no viene, volver al
// dominio del tenant que registró este service worker. Firebase guarda el
// enlace en notification.data.FCM_MSG (estructura interna del SDK).
// debe registrarse antes de firebase.messaging() y cortar el evento, para que
// el SDK no abra una segunda ventana con el mismo enlace.
self.addEventListener('notificationclick', (event) => {
  const enlace = event.notification.data?.FCM_MSG?.fcmOptions?.link
  const destino = enlace || self.registration.scope

  event.stopImmediatePropagation()
  event.notification.close()

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((ventanas) => {
        const abierta = ventanas.find((v) => v.url.startsWith(self.registration.scope))

        if (!abierta) {
          return self.clients.openWindow(destino)
        }

        return abierta.focus().then((ventana) => {
          if (!enlace) {
            return ventana
          }

          //si la pestaña no se puede redirigir, se abre el enlace en una nueva
          return ventana.navigate(enlace).catch(() => self.clients.openWindow(enlace))
        })
      })
  )
})

// muestra automáticamente las notificaciones que llegan en segundo plano,
// con el título y mensaje que envía el backend
firebase.messaging()
