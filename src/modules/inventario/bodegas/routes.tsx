import { Route } from "react-router-dom";

import SearchBodegasPage from "./pages/searchBodegas";
import NewBodegaPage from "./pages/newBodegasPage";

export const BodegasRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS GESTIÓN DE BODEGAS */}
        <Route path="/inventario/search-bodegas"       element={<SearchBodegasPage />} />
        <Route path="/inventario/new-bodega"           element={<NewBodegaPage />} />
        <Route path="/inventario/update-bodega/:id"    element={<NewBodegaPage />} />
      </Route>
    </>
  );
};