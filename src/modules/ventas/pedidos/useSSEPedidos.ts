import { useEffect } from "react";
import { API_URL } from "../../../app/config";

const getTenantFromHost = () => {
  const host = window.location.hostname;
  const parts = host.split(".");
  if (host === "localhost") return null;
  return parts.length > 1 ? parts[0] : null;
};

// Avisa en tiempo real cuando llega un pedido nuevo del tenant actual.
// EventSource no soporta headers custom, así que el token y el tenant van
// por query string (backend los acepta como fallback en JWTProtected/
// TenancyMiddleware, ver jwt.go y tenancy.go).
export const useSSEPedidos = (onPedidoNuevo: () => void) => {
  useEffect(() => {
    const tenant = getTenantFromHost();
    const token = sessionStorage.getItem("ecosis_token");
    if (!token) return;

    const params = new URLSearchParams({ token });
    if (tenant) params.set("tenant", tenant);

    const source = new EventSource(`${API_URL}/ventas/pedidos/stream?${params.toString()}`);

    source.addEventListener("pedido_nuevo", () => {
      onPedidoNuevo();
    });

    return () => {
      source.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};
