import { useState } from "react";
import { CheckCircleIcon } from "@heroicons/react/24/outline";

import Card from "../../../../shared/components/ui/Card.tsx";
import DataTable from "../../../../shared/components/common/dataTable.tsx";
import { ToastType } from "../../../../shared/components/common/toast.tsx";
import { UpdateEstadoPedidoApi } from "../api.ts";
import { CODIGO_RECHAZADO, ESTADOS_PEDIDO, PedidoDetalle } from "../type.ts";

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

interface PedidoDetalleContenidoProps {
  pedido: PedidoDetalle;
  onEstadoActualizado: () => void;
  showToast: (type: ToastType, title: string, message: string) => void;
}

// Cabecera de entrega + artículos + cambio de estado de un pedido. Se usa
// tanto en la vista expandible de la lista como en la página de detalle,
// para no duplicar esta lógica en los dos lados.
const PedidoDetalleContenido: React.FC<PedidoDetalleContenidoProps> = ({
  pedido,
  onEstadoActualizado,
  showToast,
}) => {
  const [codigoEstado, setCodigoEstado] = useState(pedido.estado_codigo);
  const [motivoRechazo, setMotivoRechazo] = useState("");
  const [guardando, setGuardando] = useState(false);

  const handleActualizarEstado = async () => {
    if (codigoEstado === CODIGO_RECHAZADO && motivoRechazo.trim() === "") {
      showToast("error", "Falta el motivo", "Debes indicar el motivo del rechazo");
      return;
    }

    setGuardando(true);
    try {
      await UpdateEstadoPedidoApi(pedido.id, {
        codigo_estado: codigoEstado,
        motivo_rechazo: motivoRechazo || undefined,
      });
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
      {/* ── Cliente y entrega ── */}
      <Card className="p-5">
        <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800 mb-4">
          Cliente y entrega
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <p className={labelCls}>Cliente</p>
            <p className={valueCls}>{pedido.entrega.cliente_nombre}</p>
          </div>
          <div>
            <p className={labelCls}>Teléfono</p>
            <p className={valueCls}>{pedido.entrega.cliente_telefono}</p>
          </div>
          <div>
            <p className={labelCls}>Documento</p>
            <p className={valueCls}>
              {pedido.entrega.tipo_documento} {pedido.entrega.cliente_documento}
            </p>
          </div>
          <div className="col-span-2 md:col-span-3">
            <p className={labelCls}>Dirección de entrega</p>
            <p className={valueCls}>{pedido.entrega.direccion_entrega}</p>
          </div>
          {pedido.entrega.referencia && (
            <div className="col-span-2 md:col-span-3">
              <p className={labelCls}>Referencia</p>
              <p className={valueCls}>{pedido.entrega.referencia}</p>
            </div>
          )}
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
          data={pedido.detalle}
          emptyMessage="Este pedido no tiene artículos"
          showPagination={false}
        />
        <div className="flex justify-end gap-8 px-5 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30 text-sm">
          <div className="text-right">
            <p className={labelCls}>Subtotal</p>
            <p className={valueCls}>{formatCOP(pedido.valor_subtotal)}</p>
          </div>
          <div className="text-right">
            <p className={labelCls}>Domicilio</p>
            <p className={valueCls}>{formatCOP(pedido.valor_domicilio)}</p>
          </div>
          <div className="text-right">
            <p className={labelCls}>Total</p>
            <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
              {formatCOP(pedido.valor_total)}
            </p>
          </div>
        </div>
      </Card>

      {/* ── Estado ── */}
      <Card className="p-5">
        <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800 mb-4">
          Estado del pedido
        </p>

        {pedido.estado_es_final ? (
          <p className={valueCls}>
            {pedido.estado_nombre}
            {pedido.motivo_rechazo && (
              <span className="block mt-1 text-xs font-normal text-gray-500 dark:text-gray-400">
                Motivo: {pedido.motivo_rechazo}
              </span>
            )}
          </p>
        ) : (
          <div className="flex flex-col md:flex-row gap-3 md:items-end">
            <div className="w-full md:w-64 space-y-1">
              <label className={labelCls}>Nuevo estado</label>
              <select
                className={selectCls}
                value={codigoEstado}
                onChange={(e) => setCodigoEstado(e.target.value)}
              >
                {ESTADOS_PEDIDO.map((estado) => (
                  <option key={estado.codigo} value={estado.codigo}>
                    {estado.nombre}
                  </option>
                ))}
              </select>
            </div>

            {codigoEstado === CODIGO_RECHAZADO && (
              <div className="w-full space-y-1">
                <label className={labelCls}>Motivo del rechazo *</label>
                <input
                  type="text"
                  value={motivoRechazo}
                  onChange={(e) => setMotivoRechazo(e.target.value)}
                  placeholder="¿Por qué se rechaza este pedido?"
                  className={selectCls}
                />
              </div>
            )}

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

export default PedidoDetalleContenido;
