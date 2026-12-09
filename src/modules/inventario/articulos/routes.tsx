import { Route } from "react-router-dom";

import SearchArticulosPage from "./pages/searchArticulos.tsx";
import NewArticuloPage from "./pages/newArticulo.tsx";
import ImportArticulosPage from "./pages/importArticulos.tsx";

export const ArticulosRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS GESTIÓN DE ARTÍCULOS */}
        <Route path="/inventario/search-articulos"    element={<SearchArticulosPage />} />
        <Route path="/inventario/new-articulo"        element={<NewArticuloPage />} />
        <Route path="/inventario/update-articulo/:id" element={<NewArticuloPage />} />
        <Route path="/inventario/import-articulos" element={<ImportArticulosPage />} />
      </Route>
    </>
  );
};