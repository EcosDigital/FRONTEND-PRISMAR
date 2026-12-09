import { AnimatePresence, motion } from "framer-motion";
import { CheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { OrdenListItem } from "../type";

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(v);

// la hora basta: el panel solo muestra órdenes del servicio en curso
const soloHora = (created: string) => created.slice(11, 16) || created;

interface OrdenesListasPanelProps {
  abierto: boolean;
  ordenes: OrdenListItem[];
  cargando: boolean;
  entregandoId: number | null;
  onEntregar: (orden: OrdenListItem) => void;
  onCerrar: () => void;
}

// órdenes listas para servir, con la entrega a un clic
const OrdenesListasPanel: React.FC<OrdenesListasPanelProps> = ({
  abierto,
  ordenes,
  cargando,
  entregandoId,
  onEntregar,
  onCerrar,
}) => (
  <AnimatePresence>
    {abierto && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCerrar}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-lg max-h-[85vh] flex flex-col bg-white dark:bg-gray-900 rounded-t-2xl sm:rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Listas para servir</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Marca la orden cuando la dejes en la mesa
              </p>
            </div>
            <button
              type="button"
              onClick={onCerrar}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
              aria-label="Cerrar"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Listado */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
            {cargando && ordenes.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Cargando órdenes...</p>
            ) : ordenes.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No hay órdenes listas para servir en este momento.
              </p>
            ) : (
              ordenes.map((orden) => (
                <div
                  key={orden.id}
                  className="flex items-center justify-between gap-3 p-4 rounded-xl border-2 border-gray-200 dark:border-gray-700"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                      Orden #{orden.id} · {orden.identificador_mesa}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatCOP(orden.valor_total)} · {soloHora(orden.created_at)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEntregar(orden)}
                    disabled={entregandoId === orden.id}
                    className="h-9 px-4 flex items-center gap-2 text-sm font-semibold rounded-lg bg-green-600 hover:bg-green-700 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                  >
                    <CheckIcon className="w-4 h-4" />
                    {entregandoId === orden.id ? "Entregando..." : "Entregar"}
                  </button>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

export default OrdenesListasPanel;
