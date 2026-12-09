import { Route } from "react-router-dom";

import SearchTrasladosPage from "./searchTraslados";
import NewTrasladoPage     from "./newTraslado";

export const TrasladosRoutes = () => {
  return (
    <>
      <Route>
        <Route path="/inventario/search-traslados"    element={<SearchTrasladosPage />} />
        <Route path="/inventario/new-traslado"        element={<NewTrasladoPage />} />
        <Route path="/inventario/traslado/:id"        element={<NewTrasladoPage />} />
      </Route>
    </>
  );
};