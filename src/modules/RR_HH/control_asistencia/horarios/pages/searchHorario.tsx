import { useEffect, useState } from "react";
import {
  PlusIcon,
  PencilIcon,
  UserPlusIcon,
  ArrowsRightLeftIcon,
} from "@heroicons/react/24/outline";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import Toast, { useToast } from "@/shared/components/common/toast";
import UnifiedSearch, {
  SearchConfig,
  SearchPayload,
} from "@/shared/components/common/searhDynamics";
import { searchGeneralApi } from "../../../../core/search/search.api";
import DataTable, {
  TableAction,
  TableColumn,
} from "@/shared/components/common/dataTable";
import PageHeader      from "@/shared/components/common/pageHeader";
import Card            from "@/shared/components/ui/Card";
import ModalAsignacion from "./modalAsignacion";
import { HorariosRecentsApi, ChangeEstadoHorarioApi } from "../api";
import { HorarioResponse } from "../types";

const SearchHorariosPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [horarios,  setHorarios]  = useState<HorarioResponse[]>([]);
  const [modalHorario, setModalHorario] = useState<HorarioResponse | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState<number | null>(null);
  const { toast, showToast, hideToast } = useToast();
  const navigate = useNavigate();

  // ── Carga inicial ─────────────────────────────────────────────
  const fetchRecents = async () => {
    try {
      setIsLoading(true);
      const res = await HorariosRecentsApi();
      setHorarios(Array.isArray(res.data) ? res.data : []);
    } catch {
      showToast("error", "Error", "No se pudieron cargar los horarios");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchRecents(); }, []);

  // ── Toast de retorno desde formulario ────────────────────────
  useEffect(() => {
    const formSuccess = sessionStorage.getItem("formSuccess");
    if (formSuccess) {
      setTimeout(() => {
        const isUpdate = formSuccess.toLowerCase().includes("actualizado");
        showToast("success", isUpdate ? "¡Actualizado!" : "¡Éxito!", formSuccess);
      }, 100);
      sessionStorage.removeItem("formSuccess");
    }
  }, [showToast]);

  // ── Búsqueda ─────────────────────────────────────────────────
  const searchConfig: SearchConfig = {
    operation: 20,
    placeholder: "Buscar horarios por nombre o código",
    availableFilters: [],
  };

  const handleSearch = async (payload: SearchPayload) => {
    try {
      setIsLoading(true);
      const res = await searchGeneralApi(payload);
      setHorarios(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // ── Cambio de estado ──────────────────────────────────────────
  const handleCambiarEstado = async (horario: HorarioResponse) => {
    setCambiandoEstado(horario.id);
    try {
      await ChangeEstadoHorarioApi(horario.id, { activo: !horario.activo });
      showToast(
        "success",
        horario.activo ? "Desactivado" : "Activado",
        `Horario "${horario.nombre}" ${horario.activo ? "desactivado" : "activado"} exitosamente`,
      );
      await fetchRecents();
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.detalle ||
        "Error al cambiar el estado";
      showToast("error", "Error", msg);
    } finally {
      setCambiandoEstado(null);
    }
  };

  // ── Modal asignación ──────────────────────────────────────────
  const handleAsignacionSuccess = () => {
    setModalHorario(null);
    showToast("success", "¡Asignado!", "Horario asignado al empleado exitosamente");
  };

  // ── Columnas ──────────────────────────────────────────────────
  const columns: TableColumn[] = [
    {
      key: "id",
      label: "#",
      render: (value: number) => (
        <span className="font-semibold">{value}</span>
      ),
    },
    {
      key: "codigo",
      label: "Código",
      render: (value: string) => (
        <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-xs font-mono font-medium">
          {value}
        </span>
      ),
    },
    {
      key: "nombre",
      label: "Horario",
      render: (value: string) => (
        <span className="font-semibold">{value}</span>
      ),
    },
    {
      key: "minutos_tolerancia",
      label: "Tolerancia",
      render: (value: number) => (
        <span className="px-3 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full text-xs font-medium">
          {value} min
        </span>
      ),
    },
    {
      key: "fecha_creacion",
      label: "Creado",
      render: (value: string) => (
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {value ? new Date(value).toLocaleDateString("es-CO") : "—"}
        </span>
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

  // ── Acciones ──────────────────────────────────────────────────
  // DataTable solo acepta valores estáticos en icon y variant.
  // El ícono y estilo del botón de estado se resuelven en el render de la columna,
  // no en el array de actions — que siempre recibe primitivos fijos.
  const actions: TableAction[] = [
    {
      label:   "Editar",
      icon:    PencilIcon,
      variant: "primary",
      onClick: (item: HorarioResponse) =>
        navigate(`/RRHH/update-horario/${item.id}`),
    },
    {
      label:   "Estado",
      icon:    ArrowsRightLeftIcon,
      variant: "secondary",
      onClick: handleCambiarEstado,
    },
    {
      label:   "Asignar",
      icon:    UserPlusIcon,
      variant: "primary",
      onClick: (item: HorarioResponse) => setModalHorario(item),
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

      {/* Modal asignación */}
      {modalHorario && (
        <ModalAsignacion
          idHorario={modalHorario.id}
          nombreHorario={modalHorario.nombre}
          onClose={() => setModalHorario(null)}
          onSuccess={handleAsignacionSuccess}
        />
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        <PageHeader
          title="Horarios Laborales"
          subtitle="Gestiona las plantillas de horarios del sistema"
          action={{
            label:   "Nuevo Horario",
            icon:    PlusIcon,
            onClick: () => navigate("/RRHH/new-horario"),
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
            data={horarios}
            actions={actions}
            isLoading={isLoading}
            emptyMessage="No se encontraron horarios registrados"
            showPagination={true}
            itemsPerPage={10}
            pageSizeOptions={[5, 10, 20, 50]}
          />
        </Card>
      </motion.div>
    </>
  );
};

export default SearchHorariosPage;