/**
 * report.ts
 * Cliente Axios singleton para el Reporting Server.
 * Análogo a axios.ts (Prisma), pero con baseURL dinámica, ApiKey y X-Tenant.
 *
 * Flujo:
 *  1. Al iniciar la app → configureReportingClient() con la conexión activa.
 *  2. Al activar una nueva conexión → configureReportingClient() de nuevo.
 *  3. El resto del código importa `reportApi` y lo usa directamente.
 */

import axios, { AxiosInstance } from "axios";

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Extrae el tenant del hostname (ej: "cliente1.localhost" → "cliente1").
 * Exportada para que api.ts pueda reutilizarla sin importar desde axios.ts (Prisma).
 */
export function getTenantFromHost(): string | null {
  const host  = window.location.hostname;
  const parts = host.split(".");
  if (host === "localhost") return null;
  return parts.length > 1 ? parts[0] : null;
}

// ── Instancia interna mutable ─────────────────────────────────────────────────

let _client: AxiosInstance | null = null;

// ── Configuración ─────────────────────────────────────────────────────────────

export interface ReportingClientConfig {
  baseURL: string;
  apiKey:  string;
  tenant:  string;
  timeout?: number;
}

/**
 * Reconfigura el cliente con los datos de la conexión activa.
 * Debe llamarse al activar una conexión desde el manager.
 */
export function configureReportingClient(config: ReportingClientConfig): void {
  _client = axios.create({
    baseURL: config.baseURL.replace(/\/+$/, ""),
    timeout: config.timeout ?? 10_000,
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `ApiKey ${config.apiKey}`,
      "X-Tenant":      config.tenant,
    },
  });

  _client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (!error.response) {
        console.error("[ReportingClient] Network error:", error.message);
      }
      return Promise.reject(error);
    }
  );
}

/**
 * Descarta el cliente actual (p.ej. al desactivar una conexión).
 */
export function clearReportingClient(): void {
  _client = null;
}

// ── Proxy público ─────────────────────────────────────────────────────────────

/**
 * Instancia lista para usar. Lanza un error descriptivo si se intenta
 * usar antes de llamar a configureReportingClient().
 */
export const reportApi: AxiosInstance = new Proxy({} as AxiosInstance, {
  get(_target, prop) {
    if (!_client) {
      throw new Error(
        "[ReportingClient] No hay una conexión activa. " +
        "Llama a configureReportingClient() antes de hacer peticiones al Reporting Server."
      );
    }
    const value = (_client as Record<string | symbol, unknown>)[prop];
    return typeof value === "function" ? value.bind(_client) : value;
  },
});