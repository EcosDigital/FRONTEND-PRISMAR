import { Route } from "react-router-dom";
import { ProtectedRoute } from "../shared/components/layout/ProtectedRoute";

import DashboardLayout from "../shared/components/layout/DashboardLayout";

import DashboardPage from "../modules/core/dashboard/DashboardPage";

/*BUSINESS
import { ManagementRoutes } from "../routes/business/management.routes";
import { ConfigRoutes } from "./core/configuracion.routes";
*/

/**GESTION MODULAR */
import {GestionModularRoutes} from '../modules/core/gestionModular/routes'
import { GestionCompanyRoutes } from "../modules/core/GestionEmpresa/routes";
import { TercerosRoutes } from "../modules/core/Terceros/routes";
import { SeguridadRoutes } from "../modules/core/seguridad/routes";

const PrivateRoutes = () => {
  return (
    <Route element={<ProtectedRoute />}>
      <Route element={<DashboardLayout />}>
      <Route path="/dashboard" element={<DashboardPage />} />
      
      {/**CONFIGURACION   */}

      {GestionModularRoutes()}
      {GestionCompanyRoutes()}
      {TercerosRoutes()}   
      {SeguridadRoutes()}   


      {/* Empresas */}
      {/* <Route path="/companies" element={<CompaniesPage />} /> */}
      {/* <Route path="/companies/:id" element={<CompanyDetailPage />} /> */}

      {/** BUSINESS */}
       {/**module management  {ManagementRoutes()} */}

    </Route>
    </Route>
  );
};

export default PrivateRoutes;