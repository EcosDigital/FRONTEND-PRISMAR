import { Route } from "react-router-dom";
import AgentesPage from "./pages/AgentesPage";

export const AgentesRoutes = () => {
  return (
    <>
      <Route path="/agentes" element={<AgentesPage />} />
    </>
  );
};
