import { Route } from "react-router-dom";

import SearchEntradasPage from "./searchEntradas";
import NewEntradaPage     from "./newEntrada";

export const EntradasRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS GESTIÓN DE ENTRADAS AL INVENTARIO */}
        <Route path="/inventario/search-entradas" element={<SearchEntradasPage />} />
        <Route path="/inventario/new-entrada"     element={<NewEntradaPage />} />
        <Route path="/inventario/entrada/:id"     element={<NewEntradaPage />} />
      </Route>
    </>
  );
};