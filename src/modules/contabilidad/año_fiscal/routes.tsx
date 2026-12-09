import { Route } from "react-router-dom";
import AñosFiscalesPage from "./añosFiscales";

export const AñosFiscalesRoutes = () => {
  return (
    <>
      <Route>
        <Route
          path="/contabilidad/anos-fiscales"
          element={<AñosFiscalesPage />}
        />
      </Route>
    </>
  );
};