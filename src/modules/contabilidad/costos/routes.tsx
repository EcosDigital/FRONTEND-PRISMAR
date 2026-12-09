import { Route } from "react-router-dom";

import SearchCentrosCostoPage from "./_pages/searchCentroCosto.tsx";
import NewCentroCostoPage from "./_pages/Newcentrocostopage.tsx";

export const CentrosCostoRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS GESTIÓN DE CENTROS DE COSTO */}
        <Route
          path="/costos/search-centros-costo"
          element={<SearchCentrosCostoPage />}
        />
        <Route
          path="/costos/new-centro-costo"
          element={<NewCentroCostoPage />}
        />
        <Route
          path="/costos/update-centro-costo/:id"
          element={<NewCentroCostoPage />}
        />
      </Route>
    </>
  );
};
