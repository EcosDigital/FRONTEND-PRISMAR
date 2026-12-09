import { Route } from "react-router-dom";

import SearchCatalogosPage from "./pages/searchCatalogos";
import NewCatalogoPage from "./pages/newCatalogoPage";
import CatalogoArticulosPage from "./pages/catalogoArticulosPage";

export const CatalogosRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS GESTIÓN DE CATÁLOGO PÚBLICO */}
        <Route path="/inventario/search-catalogos" element={<SearchCatalogosPage />} />
        <Route path="/inventario/new-catalogo" element={<NewCatalogoPage />} />
        <Route path="/inventario/update-catalogo/:id" element={<NewCatalogoPage />} />
        <Route path="/inventario/catalogo/:id/articulos" element={<CatalogoArticulosPage />} />
      </Route>
    </>
  );
};
