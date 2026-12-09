import { ReporteDefinicion } from "./types";

// ─────────────────────────────────────────────────────────────
// REGISTRO DE REPORTES
// Para agregar un nuevo reporte: añadir un objeto al array.
// La página ReportesPage lo leerá automáticamente sin cambios.
// ─────────────────────────────────────────────────────────────
export const REPORTES_DISPONIBLES: ReporteDefinicion[] = [
  {
    id:          1,
    label:       "Informe Diario de Asistencia",
    descripcion: "Muestra el estado de asistencia de todos los empleados en el rango de fechas seleccionado.",
    endpoint:    "/RRHH/reportes/diario",
  },
  // Agregar nuevos reportes aquí:
  // {
  //   id:          2,
  //   label:       "Resumen Mensual de Asistencia",
  //   descripcion: "...",
  //   endpoint:    "/RRHH/reportes/mensual",
  // },
];

// Acceso rápido por id numérico
export const getReporteById = (id: number): ReporteDefinicion | undefined =>
  REPORTES_DISPONIBLES.find(r => r.id === id);