import { Route } from "react-router-dom";

import SearchBajasPage from "./searchBajas";
import NewBajaPage     from "./newBaja";

export const BajasRoutes = () => {
  return (
    <>
      <Route>
        <Route path="/inventario/search-bajas" element={<SearchBajasPage />} />
        <Route path="/inventario/new-baja"     element={<NewBajaPage />} />
        <Route path="/inventario/baja/:id"     element={<NewBajaPage />} />
      </Route>
    </>
  );
};