import { Route } from "react-router-dom";
import SOPPage from "./pages/SopPage.tsx";

export const SOPRoutes = () => {
  return (
    <>
      <Route>
        <Route
          path="/documentacion/sop"
          element={<SOPPage />}
        />
      </Route>
    </>
  );
};