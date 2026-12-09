import { Route } from "react-router-dom";
import HistorialAsistenciaPage from "./pages/historialPage";

export const KardexAsistenciaRoutes = () => {
  return (
    <>
      <Route>
        {/** KARDEX DE ASISTENCIA */}
        <Route path="/RRHH/Historial-asistencia" element={<HistorialAsistenciaPage />} />
      </Route>
    </>
  );
};