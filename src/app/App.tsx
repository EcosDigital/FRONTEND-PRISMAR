import {
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
} from "react-router-dom";

import { ThemeProvider } from "../shared/context/ThemeContext";
import { AuthProvider } from "../shared/context/AuthContext";
import { ModuleProvider } from "../shared/context/ModuleContext";
import { ConnectionProvider } from "../shared/context/connectionContext";
import { ReportStoreProvider } from "../shared/context/reportContext";

import PublicRoutes from "./public.routes";
import TemporalRoutes from "./temporal.routes";
import PrivateRoutes from "./private.routes";

const App = () => {
  return (
    <ThemeProvider>
      <ModuleProvider>
      <AuthProvider>
      <ConnectionProvider>
        <ReportStoreProvider>
        <Router>
          <Routes>
            {/* Rutas generales de todo el proyecto */}
            {PublicRoutes()}
            {TemporalRoutes()}
            {PrivateRoutes()}
            {/* Redirección para rutas no encontradas */}
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
        </Router>
        </ReportStoreProvider>
        </ConnectionProvider>
      </AuthProvider>
      </ModuleProvider>
    </ThemeProvider>
  );
};

export default App;
