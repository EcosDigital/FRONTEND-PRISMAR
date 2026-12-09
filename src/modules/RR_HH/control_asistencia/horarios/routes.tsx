import { Route } from "react-router-dom";

import SearchHorariosPage from "./pages/searchHorario.tsx";
import NewHorarioPage     from "./pages/newHorario.tsx";

export const HorariosRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS GESTIÓN DE HORARIOS - Control de Asistencia */}
        <Route path="/RRHH/search-horarios"    element={<SearchHorariosPage />} />
        <Route path="/RRHH/new-horario"        element={<NewHorarioPage />} />
        <Route path="/RRHH/update-horario/:id" element={<NewHorarioPage />} />
      </Route>
    </>
  );
};