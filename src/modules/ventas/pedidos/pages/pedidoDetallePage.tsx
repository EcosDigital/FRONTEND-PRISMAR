import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";

import Toast, { useToast } from "../../../../shared/components/common/toast.tsx";
import PageHeader from "../../../../shared/components/common/pageHeader.tsx";
import { GetPedidoByIDApi } from "../api.ts";
import { PedidoDetalle } from "../type.ts";
import PedidoDetalleContenido from "../components/PedidoDetalleContenido.tsx";

const PedidoDetallePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const idPedido = parseInt(id || "0");
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();

  const [pedido, setPedido] = useState<PedidoDetalle | null>(null);

  const fetchPedido = useCallback(async () => {
    try {
      const data = await GetPedidoByIDApi(idPedido);
      setPedido(data);
    } catch {
      showToast("error", "Error", "No se pudo cargar el pedido");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idPedido]);

  useEffect(() => {
    fetchPedido();
  }, [fetchPedido]);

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
        className="space-y-5"
      >
        <div className="flex items-start justify-between">
          <PageHeader
            title={pedido ? `Pedido #${pedido.id}` : "Pedido"}
            subtitle={pedido ? `Recibido el ${pedido.created_at}` : ""}
          />
          <button
            onClick={() => navigate("/ventas/search-pedidos")}
            className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors shadow-sm flex-shrink-0 mt-1"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            Volver
          </button>
        </div>

        {pedido && (
          <PedidoDetalleContenido
            pedido={pedido}
            onEstadoActualizado={fetchPedido}
            showToast={showToast}
          />
        )}
      </motion.div>
    </>
  );
};

export default PedidoDetallePage;
