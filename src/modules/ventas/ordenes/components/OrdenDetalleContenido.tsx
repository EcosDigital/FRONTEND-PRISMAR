import { useState } from "react";
import { CheckCircleIcon } from "@heroicons/react/24/outline";

import Card from "../../../../shared/components/ui/Card.tsx";
import DataTable from "../../../../shared/components/common/dataTable.tsx";
import { ToastType } from "../../../../shared/components/common/toast.tsx";
import { UpdateEstadoOrdenApi } from "../api.ts";
import { ESTADOS_ORDEN, OrdenDetalle } from "../type.ts";

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(v);

const labelCls = "text-xs font-medium text-gray-600 dark:text-gray-400";
const valueCls = "text-sm font-semibold text-gray-800 dark:text-gray-200";

const selectCls = [
  "w-full h-9 px-3 text-sm rounded-lg transition-colors",
  "border border-gray-300 dark:border-gray-700",
  "bg-gray-50 dark:bg-gray-800",
  "text-gray-800 dark:text-gray-200",
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400",
].join(" ");

interface OrdenDetalleContenidoProps {
  orden: OrdenDetalle;
  onEstadoActualizado: () => void;
  showToast: (type: ToastType, title: string, message: string) => void;
}

// Mismo layout que PedidoDetalleContenido (domicilios), pero sin bloque de
// cliente/entrega — en su lugar la mesa — y sin línea de domicilio en el
// total, ya que un pedido de mesa no lleva costo de envío.
const OrdenDetalleContenido: React.FC<OrdenDetalleContenidoProps> = ({
  orden,
  onEstadoActualizado,
  showToast,
}) => {
  const [codigoEstado, setCodigoEstado] = useState(orden.estado_codigo);
  const [guardando, setGuardando] = useState(false);

  const handleActualizarEstado = async () => {
    setGuardando(true);
    try {
      await UpdateEstadoOrdenApi(orden.id, { codigo_estado: codigoEstado });
      showToast("success", "¡Listo!", "Estado actualizado");
      onEstadoActualizado();
    } catch (error: any) {
      const msg = error.response?.data?.error || "No se pudo actualizar el estado";
      showToast("error", "Error", msg);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* ── Mesa ── */}
      <Card className="p-5">
        <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800 mb-4">
          Mesa
        </p>
        <div>
          <p className={labelCls}>Identificador</p>
          <p className={valueCls}>{orden.identificador_mesa}</p>
        </div>
      </Card>

      {/* ── Artículos ── */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Artículos
          </p>
        </div>
        <DataTable
          columns={[
            { key: "codigo", label: "Código" },
            { key: "nombre", label: "Artículo" },
            { key: "cantidad", label: "Cantidad" },
            {
              key: "precio_unitario",
              label: "Precio unitario",
              render: (value: number) => formatCOP(value),
            },
            {
              key: "subtotal",
              label: "Subtotal",
              render: (value: number) => <span className="font-semibold">{formatCOP(value)}</span>,
            },
          ]}
          data={orden.detalle}
          emptyMessage="Esta orden no tiene artículos"
          showPagination={false}
        />
        <div className="flex justify-end gap-8 px-5 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30 text-sm">
          <div className="text-right">
            <p className={labelCls}>Subtotal</p>
            <p className={valueCls}>{formatCOP(orden.valor_subtotal)}</p>
          </div>
          <div className="text-right">
            <p className={labelCls}>Total</p>
            <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
              {formatCOP(orden.valor_total)}
            </p>
          </div>
        </div>
      </Card>

      {/* ── Estado ── */}
      <Card className="p-5">
        <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800 mb-4">
          Estado de la orden
        </p>

        {orden.estado_es_final ? (
          <p className={valueCls}>{orden.estado_nombre}</p>
        ) : (
          <div className="flex flex-col md:flex-row gap-3 md:items-end">
            <div className="w-full md:w-64 space-y-1">
              <label className={labelCls}>Nuevo estado</label>
              <select
                className={selectCls}
                value={codigoEstado}
                onChange={(e) => setCodigoEstado(e.target.value)}
              >
                {ESTADOS_ORDEN.map((estado) => (
                  <option key={estado.codigo} value={estado.codigo}>
                    {estado.nombre}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleActualizarEstado}
              disabled={guardando}
              className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm flex-shrink-0"
            >
              {guardando ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <CheckCircleIcon className="w-4 h-4" />
              )}
              Actualizar estado
            </button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default OrdenDetalleContenido;
