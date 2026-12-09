import { Route } from "react-router-dom";
import PeriodosContablesPage from "./page";

// La página requiere recibir los años fiscales disponibles.
// Puedes adaptarlo para que los obtenga internamente si así lo prefiere el proyecto.
// Aquí se sigue el patrón del módulo anos-fiscales: importación directa del componente.

export const PeriodosContablesRoutes = () => {
  return (
    <>
      <Route>
        <Route
          path="/contabilidad/periodos-contables"
          element={<PeriodosContablesPage />}
        />
      </Route>
    </>
  );
};