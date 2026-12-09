import { Route } from "react-router-dom";
import EcoPage from "./pages/EcoPage";

export const EcoRoutes = () => {
  return (
    <>
      <Route path="/eco" element={<EcoPage />} />
    </>
  );
};
