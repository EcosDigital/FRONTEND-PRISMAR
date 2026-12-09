import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDownIcon, ChevronUpIcon, ArrowRightCircleIcon } from "@heroicons/react/24/outline";
import { AnimatePresence, motion } from "framer-motion";

import Toast, { useToast } from "../../../../shared/components/common/toast.tsx";
import PageHeader from "../../../../shared/components/common/pageHeader.tsx";
import Card from "../../../../shared/components/ui/Card.tsx";
import { GetPedidoByIDApi, PedidosRecentsApi, UpdateEstadoPedidoApi } from "../api.ts";
import { ESTADOS_PEDIDO, getSiguienteEstado, PedidoDetalle, PedidoListItem } from "../type.ts";
import { useSSEPedidos } from "../useSSEPedidos.ts";
import PedidoDetalleContenido from "../components/PedidoDetalleContenido.tsx";
import { GetOrdenByIDApi, OrdenesRecentsApi, UpdateEstadoOrdenApi } from "../../ordenes/api.ts";
import { ESTADOS_ORDEN, getSiguienteEstadoOrden, OrdenDetalle, OrdenListItem } from "../../ordenes/type.ts";
import { useSSEOrdenes } from "../../ordenes/useSSEOrdenes.ts";
import OrdenDetalleContenido from "../../ordenes/components/OrdenDetalleContenido.tsx";

const FILTRO_TODOS = "TODOS";

// Fila unificada: un pedido a domicilio (Mi Llave) o una orden de mesa,
// normalizados a la misma forma para mostrarlos en una sola tabla. Los
// códigos de estado NO se comparan entre orígenes (001-009 de pedidos vs.
// 001-005 de órdenes son catálogos distintos con el mismo prefijo) — todo
// lo que depende del estado se resuelve mirando `origen` primero.
interface FilaUnificada {
  id: number;
  origen: "Domicilio" | "Pedido";
  nombre: string; // cliente_nombre (domicilio) o identificador_mesa (pedido de mesa)
  estado_codigo: string;
  estado_nombre: string;
  valor_total: number;
  created_at: string;
}

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(v);

// Basado en el nombre del estado (no el código, que se repite entre
// orígenes con significados distintos) — los nombres finales/de tránsito
// sí son consistentes entre ambos catálogos.
const estadoBadgeClass = (nombre: string) => {
  if (nombre === "Entregado") return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";
  if (nombre === "Rechazado" || nombre === "Cancelado")
    return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";
  if (nombre === "En camino" || nombre === "Llegando")
    return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300";
  return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300";
};

const origenBadgeClass = (origen: FilaUnificada["origen"]) =>
  origen === "Domicilio"
    ? "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300"
    : "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300";

// Lista de filtros: unión de los nombres de ambos catálogos de estado, sin
// duplicados (varios nombres son compartidos a propósito: Solicitado, En
// preparación, Entregado, Cancelado).
const NOMBRES_FILTRO = Array.from(
  new Set([...ESTADOS_PEDIDO.map((e) => e.nombre), ...ESTADOS_ORDEN.map((e) => e.nombre)]),
);

const claveDetalle = (item: FilaUnificada) => `${item.origen}:${item.id}`;

const SearchPedidosPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [pedidos, setPedidos] = useState<PedidoListItem[]>([]);
  const [ordenes, setOrdenes] = useState<OrdenListItem[]>([]);
  const [filtroEstado, setFiltroEstado] = useState<string>(FILTRO_TODOS);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [detalleCache, setDetalleCache] = useState<Record<string, PedidoDetalle | OrdenDetalle>>({});
  const [loadingDetalleKey, setLoadingDetalleKey] = useState<string | null>(null);
  const { toast, showToast, hideToast } = useToast();

  const fetchRecents = useCallback(async () => {
    try {
      setIsLoading(true);
      const [resPedidos, resOrdenes] = await Promise.all([PedidosRecentsApi(), OrdenesRecentsApi()]);
      setPedidos(resPedidos.data.data);
      setOrdenes(resOrdenes.data.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecents();
  }, [fetchRecents]);

  useSSEPedidos(() => {
    showToast("success", "¡Pedido nuevo!", "Llegó un pedido nuevo de Mi Llave");
    fetchRecents();
  });

  useSSEOrdenes(() => {
    showToast("success", "¡Pedido nuevo!", "Se registró un nuevo pedido de mesa");
    fetchRecents();
  });

  const filas: FilaUnificada[] = useMemo(() => {
    const filasPedidos: FilaUnificada[] = pedidos.map((p) => ({
      id: p.id,
      origen: "Domicilio",
      nombre: p.cliente_nombre,
      estado_codigo: p.estado_codigo,
      estado_nombre: p.estado_nombre,
      valor_total: p.valor_total,
      created_at: p.created_at,
    }));

    const filasOrdenes: FilaUnificada[] = ordenes.map((o) => ({
      id: o.id,
      origen: "Pedido",
      nombre: o.identificador_mesa,
      estado_codigo: o.estado_codigo,
      estado_nombre: o.estado_nombre,
      valor_total: o.valor_total,
      created_at: o.created_at,
    }));

    return [...filasPedidos, ...filasOrdenes].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }, [pedidos, ordenes]);

  const refrescarDetalle = useCallback(async (item: FilaUnificada) => {
    try {
      const data =
        item.origen === "Domicilio" ? await GetPedidoByIDApi(item.id) : await GetOrdenByIDApi(item.id);
      setDetalleCache((prev) => ({ ...prev, [claveDetalle(item)]: data }));
    } catch {
      // si falla, el panel expandido simplemente se queda con lo último cargado
    }
  }, []);

  const handleToggleDetalle = (item: FilaUnificada) => {
    const key = claveDetalle(item);

    if (expandedKey === key) {
      setExpandedKey(null);
      return;
    }

    setExpandedKey(key);
    if (!detalleCache[key]) {
      setLoadingDetalleKey(key);
      refrescarDetalle(item).finally(() => setLoadingDetalleKey(null));
    }
  };

  const handleAvanzarEstado = async (item: FilaUnificada) => {
    if (item.origen === "Domicilio") {
      const siguiente = getSiguienteEstado(item.estado_codigo);
      if (!siguiente) return;

      try {
        await UpdateEstadoPedidoApi(item.id, { codigo_estado: siguiente.codigo });
        showToast("success", "¡Listo!", `Pedido #${item.id} pasó a "${siguiente.nombre}"`);
        fetchRecents();
        if (detalleCache[claveDetalle(item)]) refrescarDetalle(item);
      } catch (error: any) {
        showToast("error", "Error", error.response?.data?.error || "No se pudo actualizar el estado");
      }
      return;
    }

    const siguiente = getSiguienteEstadoOrden(item.estado_codigo);
    if (!siguiente) return;

    try {
      await UpdateEstadoOrdenApi(item.id, { codigo_estado: siguiente.codigo });
      showToast("success", "¡Listo!", `Orden #${item.id} pasó a "${siguiente.nombre}"`);
      fetchRecents();
      if (detalleCache[claveDetalle(item)]) refrescarDetalle(item);
    } catch (error: any) {
      showToast("error", "Error", error.response?.data?.error || "No se pudo actualizar el estado");
    }
  };

  const filasFiltradas = useMemo(() => {
    if (filtroEstado === FILTRO_TODOS) return filas;
    return filas.filter((f) => f.estado_nombre === filtroEstado);
  }, [filas, filtroEstado]);

  return (
    <>
      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={5000}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        <PageHeader title="Pedidos" subtitle="Domicilios (Mi Llave) y pedidos de mesa" />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFiltroEstado(FILTRO_TODOS)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
              filtroEstado === FILTRO_TODOS
                ? "bg-blue-600 text-white"
                : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
            }`}
          >
            Todos
          </button>
          {NOMBRES_FILTRO.map((nombre) => (
            <button
              key={nombre}
              type="button"
              onClick={() => setFiltroEstado(nombre)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
                filtroEstado === nombre
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              {nombre}
            </button>
          ))}
        </div>

        {isLoading && filas.length === 0 && (
          <Card className="p-8 text-center text-sm text-gray-400">Cargando pedidos...</Card>
        )}

        {!isLoading && filasFiltradas.length === 0 && (
          <Card className="p-8 text-center text-sm text-gray-400">No hay pedidos con este estado</Card>
        )}

        {filasFiltradas.length > 0 && (
          <div className="hidden md:grid grid-cols-7 gap-3 px-5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            <span>#</span>
            <span>Origen</span>
            <span>Cliente / Mesa</span>
            <span>Valor total</span>
            <span>Estado</span>
            <span>Fecha</span>
            <span className="text-right">Acciones</span>
          </div>
        )}

        <div className="space-y-3">
          {filasFiltradas.map((item) => {
            const key = claveDetalle(item);
            const isExpanded = expandedKey === key;
            const puedeAvanzar =
              item.origen === "Domicilio"
                ? getSiguienteEstado(item.estado_codigo) !== null
                : getSiguienteEstadoOrden(item.estado_codigo) !== null;

            return (
              <Card key={key} className="overflow-hidden">
                <div className="grid grid-cols-2 md:grid-cols-7 gap-3 items-center px-5 py-4">
                  <span className="font-semibold text-sm text-gray-800 dark:text-gray-200">#{item.id}</span>
                  <span>
                    <span className={`px-3 py-1 text-xs rounded-full font-medium ${origenBadgeClass(item.origen)}`}>
                      {item.origen}
                    </span>
                  </span>
                  <span className="font-semibold text-sm text-gray-800 dark:text-gray-200 truncate">
                    {item.nombre}
                  </span>
                  <span className="font-semibold text-sm text-gray-800 dark:text-gray-200">
                    {formatCOP(item.valor_total)}
                  </span>
                  <span>
                    <span
                      className={`px-3 py-1 text-xs rounded-full font-medium ${estadoBadgeClass(item.estado_nombre)}`}
                    >
                      {item.estado_nombre}
                    </span>
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{item.created_at}</span>
                  <div className="flex items-center justify-end gap-2">
                    {puedeAvanzar && (
                      <button
                        type="button"
                        title="Avanzar estado"
                        onClick={() => handleAvanzarEstado(item)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      >
                        <ArrowRightCircleIcon className="w-5 h-5" />
                      </button>
                    )}
                    <button
                      type="button"
                      title={isExpanded ? "Ocultar detalle" : "Ver detalle"}
                      onClick={() => handleToggleDetalle(item)}
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                    >
                      {isExpanded ? (
                        <ChevronUpIcon className="w-5 h-5" />
                      ) : (
                        <ChevronDownIcon className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden border-t border-gray-200 dark:border-gray-800"
                    >
                      <div className="p-4 bg-gray-50 dark:bg-gray-900/40">
                        {loadingDetalleKey === key && !detalleCache[key] ? (
                          <p className="text-sm text-gray-400 text-center py-6">Cargando detalle...</p>
                        ) : detalleCache[key] ? (
                          item.origen === "Domicilio" ? (
                            <PedidoDetalleContenido
                              pedido={detalleCache[key] as PedidoDetalle}
                              onEstadoActualizado={() => {
                                fetchRecents();
                                refrescarDetalle(item);
                              }}
                              showToast={showToast}
                            />
                          ) : (
                            <OrdenDetalleContenido
                              orden={detalleCache[key] as OrdenDetalle}
                              onEstadoActualizado={() => {
                                fetchRecents();
                                refrescarDetalle(item);
                              }}
                              showToast={showToast}
                            />
                          )
                        ) : (
                          <p className="text-sm text-red-400 text-center py-6">
                            No se pudo cargar el detalle
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>
      </motion.div>
    </>
  );
};

export default SearchPedidosPage;
