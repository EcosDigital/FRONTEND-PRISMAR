import { Route } from "react-router-dom";
import ProyectosPage from "./pages/proyectos.tsx";
import GestionProyectoPage from "@/modules/gestion_organizacional/proyectos/pages/gesion.tsx";

export const ProyectosRoutes = () => {
  return (
    <>
      <Route>
        {/* Listado de proyectos */}
        <Route
          path="/organizacion/proyectos"
          element={<ProyectosPage />}
        />
        {/* Gestión individual de un proyecto */}
        <Route
          path="/organizacion/proyectos/:id/gestion"
          element={<GestionProyectoPage />}
        />
      </Route>
    </>
  );
};