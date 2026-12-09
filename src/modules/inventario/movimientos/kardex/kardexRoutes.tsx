import { Route } from "react-router-dom";
import KardexPage from "./kardexPage";

export const KardexRoutes = () => {
  return (
    <>
      <Route>
        {/** KARDEX DE INVENTARIO */}
        <Route path="/inventario/kardex" element={<KardexPage />} />
      </Route>
    </>
  );
};