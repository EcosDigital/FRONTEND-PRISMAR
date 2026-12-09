import { Route } from "react-router-dom";

import SearchCuentasPage from "./pages/searchCuentas.tsx";
import NewCuentaPage     from "./pages/newCuenta.tsx";
import ImportCuentasPage from "./pages/importCuentas.tsx";

export const CuentasRoutes = () => {
  return (
    <>
      <Route>
        <Route path="/contabilidad/search-cuentas"               element={<SearchCuentasPage />} />
        <Route path="/contabilidad/new-cuenta"            element={<NewCuentaPage />} />
        <Route path="/contabilidad/update-cuenta/:id"     element={<NewCuentaPage />} />
        <Route path="/contabilidad/import-cuentas"          element={<ImportCuentasPage />} />
      </Route>
    </>
  );
};