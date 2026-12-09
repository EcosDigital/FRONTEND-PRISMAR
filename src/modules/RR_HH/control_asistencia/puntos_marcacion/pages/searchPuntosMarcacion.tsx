import { useEffect, useRef, useState } from "react";
import { PlusIcon, PencilIcon, ArrowPathIcon, QrCodeIcon } from "@heroicons/react/24/outline";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import QRCode from "qrcode";

import Toast, { useToast } from "../../../../../shared/components/common/toast.tsx";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "../../../../../shared/components/common/searhDynamics.tsx";
import { searchGeneralApi } from "../../../../core/search/search.api.ts";
import DataTable, {
  TableAction,
  TableColumn,
} from "../../../../../shared/components/common/dataTable.tsx";
import PageHeader from "../../../../../shared/components/common/pageHeader.tsx";
import Card from "../../../../../shared/components/ui/Card.tsx";
import { PuntosMarcacionRecentsApi, CambioEstadoPuntoMarcacionApi } from "../api.ts";
import { PuntoMarcacionResponse } from "../type.ts";

// ─── Modal QR ─────────────────────────────────────────────────────────────────

interface QRModalProps {
  punto: PuntoMarcacionResponse | null;
  onClose: () => void;
}

const QRModal: React.FC<QRModalProps> = ({ punto, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!punto || !canvasRef.current) return;

    // Extraer el subdominio del hostname actual (ej: "empresa" de "empresa.prismar.org")
    const hostname = window.location.hostname;
    const subdomain = hostname.split(".")[0];
    const qrUrl = `https://${subdomain}.prismar.org/RRHH/m?token=${punto.token_qr}`;

    QRCode.toCanvas(canvasRef.current, qrUrl, {
      width: 280,
      margin: 2,
      color: {
        dark: "#1e293b",
        light: "#ffffff",
      },
    });
  }, [punto]);

  if (!punto) return null;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = `QR_${punto.nombre.replace(/\s+/g, "_")}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  };

  const handlePrint = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL("image/png");
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>QR - ${punto.nombre}</title>
          <style>
            body { margin: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; font-family: sans-serif; }
            img { width: 280px; height: 280px; }
            h2 { margin: 16px 0 4px; font-size: 18px; color: #1e293b; }
            p  { margin: 0; font-size: 13px; color: #64748b; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <img src="${dataUrl}" alt="QR ${punto.nombre}" />
          <h2>${punto.nombre}</h2>
          <p>${punto.tipo_punto}</p>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-5 w-full max-w-sm mx-4"
      >
        {/* Header */}
        <div className="text-center">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            {punto.nombre}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {punto.tipo_punto}
          </p>
        </div>

        {/* QR Canvas */}
        <div className="p-4 bg-white rounded-xl border-2 border-gray-100 dark:border-gray-700">
          <canvas ref={canvasRef} />
        </div>

        {/* Token */}
        <p className="text-xs font-mono text-gray-400 dark:text-gray-500 text-center break-all px-2">
          {punto.token_qr}
        </p>

        {/* Acciones */}
        <div className="flex gap-3 w-full">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg
              bg-indigo-500 hover:bg-indigo-600 border border-indigo-600
              text-white text-sm font-medium transition-colors duration-200"
          >
            <QrCodeIcon className="w-4 h-4" />
            Descargar
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg
              bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600
              text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors duration-200"
          >
            Imprimir
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          Cerrar
        </button>
      </motion.div>
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

const SearchPuntosMarcacionPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [puntos, setPuntos] = useState<PuntoMarcacionResponse[]>([]);
  const [puntoQR, setPuntoQR] = useState<PuntoMarcacionResponse | null>(null);
  const { toast, showToast, hideToast } = useToast();
  const navigate = useNavigate();

  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await PuntosMarcacionRecentsApi();
      setPuntos(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecents();
  }, []);

  useEffect(() => {
    const formSuccess = sessionStorage.getItem("formSuccess");
    if (formSuccess) {
      setTimeout(() => {
        const isUpdate = formSuccess.toLowerCase().includes("actualizado");
        showToast(
          "success",
          isUpdate ? "¡Actualizado!" : "¡Éxito!",
          formSuccess,
        );
      }, 100);
      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  const searchConfig: SearchConfig = {
    operation: 20,
    placeholder: "Buscar puntos de marcación por nombre",
    availableFilters: [],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setPuntos(res.data);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: PuntoMarcacionResponse) => {
    navigate(`/control-asistencia/update-punto-marcacion/${item.id}`);
  };

  const handleToggleEstado = async (item: PuntoMarcacionResponse) => {
    try {
      await CambioEstadoPuntoMarcacionApi(item.id, !item.activo);
      showToast(
        "success",
        "¡Éxito!",
        `Punto de marcación ${!item.activo ? "activado" : "inactivado"} exitosamente`,
      );
      fetchRecents();
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error || "Error al cambiar el estado";
      showToast("error", "¡Error!", errorMsg);
    }
  };

  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: number) => (
        <span className="font-semibold">{value}</span>
      ),
    },
    {
      key: "nombre",
      label: "Nombre",
      render: (value: string) => (
        <span className="font-semibold">{value}</span>
      ),
    },
    {
      key: "tipo_punto",
      label: "Tipo",
      render: (value: string) => (
        <span className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "radio_metros",
      label: "Radio (m)",
      render: (value: number) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">{value} m</span>
      ),
    },
    {
      key: "activo",
      label: "Estado",
      render: (value: boolean) => (
        <span
          className={`px-3 py-1 text-xs rounded-full font-medium ${
            value
              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
              : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
          }`}
        >
          {value ? "Activo" : "Inactivo"}
        </span>
      ),
    },
  ];

  const actions: TableAction[] = [
    {
      label: "Ver QR",
      icon: QrCodeIcon,
      onClick: (item: PuntoMarcacionResponse) => setPuntoQR(item),
      variant: "secondary",
    },
    {
      label: "Editar",
      icon: PencilIcon,
      onClick: handleEdit,
      variant: "primary",
    },
    {
      label: "Cambiar estado",
      icon: ArrowPathIcon,
      onClick: handleToggleEstado,
      variant: "secondary",
    },
  ];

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

      {/* Modal QR */}
      {puntoQR && (
        <QRModal punto={puntoQR} onClose={() => setPuntoQR(null)} />
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        <PageHeader
          title="Puntos de Marcación"
          subtitle="Gestiona los puntos de registro de asistencia mediante QR"
          action={{
            label: "Nuevo Punto",
            icon: PlusIcon,
            onClick: () => navigate("/control-asistencia/new-punto-marcacion"),
            variant: "primary",
          }}
        />

        <Card className="p-6">
          <UnifiedSearch
            config={searchConfig}
            onSearch={handleSearch}
            loading={isLoading}
          />
        </Card>

        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={puntos}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron puntos de marcación"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default SearchPuntosMarcacionPage;