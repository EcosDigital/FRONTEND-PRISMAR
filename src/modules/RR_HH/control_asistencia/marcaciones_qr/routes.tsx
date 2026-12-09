import { Route } from "react-router-dom";
import MarcacionPage from "./marcacionesPage.tsx";

export const MarcacionRoutes = () => {
  return (
    <Route path="/RRHH/m" element={<MarcacionPage />} />
  );
};