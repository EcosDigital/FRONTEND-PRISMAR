import { useEffect } from "react";
import { API_URL } from "../../../app/config";

const getTenantFromHost = () => {
  const host = window.location.hostname;
  const parts = host.split(".");
  if (host === "localhost") return null;
  return parts.length > 1 ? parts[0] : null;
};

// Avisa en tiempo real cuando llega una orden de mesa nueva del tenant
// actual. Mismo patrón que useSSEPedidos, contra un canal propio del
// tenant (ver backend/src/modules/ventas/ordenes/realtime.go).
export const useSSEOrdenes = (onOrdenNueva: () => void) => {
  useEffect(() => {
    const tenant = getTenantFromHost();
    const token = sessionStorage.getItem("ecosis_token");
    if (!token) return;

    const params = new URLSearchParams({ token });
    if (tenant) params.set("tenant", tenant);

    const source = new EventSource(`${API_URL}/ventas/ordenes/stream?${params.toString()}`);

    source.addEventListener("orden_nueva", () => {
      onOrdenNueva();
    });

    return () => {
      source.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};
