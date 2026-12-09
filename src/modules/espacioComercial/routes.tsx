import { Route } from "react-router-dom";
import EspacioComercialPage from "./pages/EspacioComercialPage";

export const EspacioComercialRoutes = () => {
  return (
    <>
      <Route path="/espacio-comercial" element={<EspacioComercialPage />} />
    </>
  );
};
