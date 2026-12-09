import { Route } from "react-router-dom";

import SearchPuntosMarcacionPage from "./pages/searchPuntosMarcacion";
import NewPuntoMarcacionPage from "./pages/newPuntosMarcacion";

export const PuntosMarcacionRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS GESTIÓN DE PUNTOS DE MARCACIÓN */}
        <Route path="/RRHH/search-puntos-marcacion"       element={<SearchPuntosMarcacionPage />} />
        <Route path="/control-asistencia/new-punto-marcacion"           element={<NewPuntoMarcacionPage />} />
        <Route path="/control-asistencia/update-punto-marcacion/:id"    element={<NewPuntoMarcacionPage />} />
      </Route>
    </>
  );
};