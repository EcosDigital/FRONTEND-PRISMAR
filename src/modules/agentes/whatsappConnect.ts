import { META_APP_ID, META_CONFIG_ID, META_API_VERSION } from "./whatsappConfig";

declare global {
  interface Window {
    FB?: any;
    fbAsyncInit?: () => void;
  }
}

export interface ResultadoRegistroWhatsApp {
  codigo: string;
  id_telefono_meta: string;
  id_cuenta_meta: string;
  coexistencia: boolean;
}

let sdkPromise: Promise<void> | null = null;

// Carga el SDK de Meta una sola vez
function cargarSdk(): Promise<void> {
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve, reject) => {
    window.fbAsyncInit = () => {
      window.FB.init({ appId: META_APP_ID, autoLogAppEvents: true, xfbml: true, version: META_API_VERSION });
      resolve();
    };

    const script = document.createElement("script");
    script.src = "https://connect.facebook.net/en_US/sdk.js";
    script.async = true;
    script.defer = true;
    script.crossOrigin = "anonymous";
    script.onerror = () => {
      sdkPromise = null;
      reject(new Error("No se pudo cargar el registro de Meta. Revisa tu conexión o desactiva el bloqueador de anuncios."));
    };
    document.body.appendChild(script);
  });

  return sdkPromise;
}

// Abre la ventana de Meta y devuelve los datos que Prismar necesita para conectar el número
export async function abrirRegistroWhatsApp(): Promise<ResultadoRegistroWhatsApp> {
  await cargarSdk();

  return new Promise((resolve, reject) => {
    let codigo: string | null = null;
    let datos: { phone_number_id: string; waba_id: string; coexistencia: boolean } | null = null;

    const limpiar = () => window.removeEventListener("message", alMensaje);

    const terminar = () => {
      if (!codigo || !datos) return;
      limpiar();
      resolve({
        codigo,
        id_telefono_meta: datos.phone_number_id,
        id_cuenta_meta: datos.waba_id,
        coexistencia: datos.coexistencia,
      });
    };

    // Meta avisa por mensaje qué número y qué cuenta eligió la persona
    function alMensaje(event: MessageEvent) {
      if (!event.origin.endsWith("facebook.com")) return;
      try {
        const msg = JSON.parse(event.data);
        if (msg.type !== "WA_EMBEDDED_SIGNUP") return;
        console.info("[WhatsApp] evento de Meta:", msg.event);

        if (msg.event === "FINISH" || msg.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING") {
          datos = {
            phone_number_id: msg.data.phone_number_id ?? "",
            waba_id: msg.data.waba_id,
            coexistencia: msg.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING",
          };
          terminar();
        } else if (msg.event === "CANCEL") {
          limpiar();
          reject(new Error("Cancelaste el registro de WhatsApp."));
        } else if (msg.event === "ERROR") {
          limpiar();
          reject(new Error(msg.data?.error_message ?? "Meta reportó un error al registrar el número."));
        }
      } catch {
        // mensaje que no es del registro
      }
    }
    window.addEventListener("message", alMensaje);

    window.FB.login(
      (response: any) => {
        console.info("[WhatsApp] respuesta de Meta:", response?.status, response?.authResponse?.code ? "con código" : "sin código");
        if (response?.authResponse?.code) {
          codigo = response.authResponse.code;
          terminar();
          // si Meta no avisa qué número se eligió, no quedarse esperando
          setTimeout(() => {
            if (!datos) {
              limpiar();
              reject(new Error("Meta no devolvió el número elegido. Vuelve a intentarlo."));
            }
          }, 15000);
        } else {
          limpiar();
          reject(new Error("No se completó el registro con Meta."));
        }
      },
      { config_id: META_CONFIG_ID, response_type: "code", override_default_response_type: true, extras: { setup: {}, featureType: "whatsapp_business_app_onboarding", sessionInfoVersion: "3" } }
    );
  });
}
