import { Route } from "react-router-dom";

import ProspeccionPage from "./pages/scrapping.tsx";

export const ProspeccionRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS MÓDULO PROSPECCIÓN / SCRAPING */}
        <Route path="/internal/prospeccion" element={<ProspeccionPage />} />
      </Route>
    </>
  );
};