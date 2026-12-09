import { Route } from "react-router-dom";
import ReportesPage from "./reportesPage";

export const ReportesAsistenciaRoutes = () => {
  return (
    <>
      <Route>
        {/** INFORMES CONSOLIDADOS — Control de Asistencia */}
        <Route path="/RRHH/control-asistencia/informes" element={<ReportesPage />} />
      </Route>
    </>
  );
};