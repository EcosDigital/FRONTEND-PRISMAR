import { Route } from "react-router-dom";

import FiadosPage from "./fiadosPage.tsx";

export const FiadosRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS GESTIÓN DE ARTÍCULOS */}
        <Route path="/ventas/search-fiados"    element={<FiadosPage />} />
      </Route>
    </>
  );
};