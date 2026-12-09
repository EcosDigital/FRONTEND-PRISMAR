import { Route } from "react-router-dom";
import { ProtectedRoute } from "../shared/components/layout/ProtectedRoute";

import DashboardLayout from "../shared/components/layout/DashboardLayout";

import DashboardPage from "../modules/core/dashboard/DashboardPage";
//subdashboard
import InventarioSubDashPage from "@/modules/core/dashboard/inventarioPage.tsx";

/*BUSINESS
import { ManagementRoutes } from "../routes/business/management.routes";
import { ConfigRoutes } from "./core/configuracion.routes";
*/

/**GESTION MODULAR */
import {GestionModularRoutes} from '../modules/core/gestionModular/routes'
import { GestionCompanyRoutes } from "../modules/core/GestionEmpresa/routes";
import { TercerosRoutes } from "../modules/core/Terceros/routes";
import { SeguridadRoutes } from "../modules/core/seguridad/routes";
import { ComprobantesRoutes } from "../modules/core/comprobantes/routes";
import { EstructuraFisicaRoutes } from "../modules/core/estructura_fisica/routes";
import { NotificacionesRoutes } from "../modules/core/notificaciones/routes";
import { ParametrosGeneralesRoutes } from "../modules/core/parametros_generales/routes";
import { GestionesRoutes } from "../modules/gestiones/routes";
import { BodegasRoutes } from "../modules/inventario/bodegas/routes";
import { ArticulosRoutes } from "../modules/inventario/articulos/routes";
import { CatalogosRoutes } from "../modules/inventario/catalogos/routes";
import { EntradasRoutes } from "../modules/inventario/movimientos/entradas/routes";
import { TrasladosRoutes } from "../modules/inventario/movimientos/traslados/routes";
import { BajasRoutes } from "../modules/inventario/movimientos/bajas/routes";
import { KardexRoutes } from "../modules/inventario/movimientos/kardex/kardexRoutes";

import { PuntosMarcacionRoutes } from "../modules/RR_HH/control_asistencia/puntos_marcacion/routes";
import { MarcacionRoutes } from "../modules/RR_HH/control_asistencia/marcaciones_qr/routes";
import {HorariosRoutes} from "@/modules/RR_HH/control_asistencia/horarios/routes.tsx";
import { KardexAsistenciaRoutes } from "@/modules/RR_HH/control_asistencia/historial/routes.tsx";
import { ReportesAsistenciaRoutes } from "@/modules/RR_HH/control_asistencia/reportes/routes.tsx";


// CONTABILIDAD
import { CentrosCostoRoutes } from "@/modules/contabilidad/costos/routes.tsx";
import { CuentasRoutes } from "@/modules/contabilidad/planCuentas/routes.tsx";
import { AñosFiscalesRoutes } from "@/modules/contabilidad/año_fiscal/routes.tsx";

//COMPRAS
import { OrdenesCompraRoutes } from "@/modules/compras/routes.tsx";

//VENTAS
import { FiadosRoutes } from "@/modules/ventas/fiados/routes.tsx";
import { PedidosRoutes } from "@/modules/ventas/pedidos/routes.tsx";
import { OrdenesRoutes } from "@/modules/ventas/ordenes/routes.tsx";

//ESPACIO COMERCIAL
import { EspacioComercialRoutes } from "@/modules/espacioComercial/routes.tsx";

//AGENTES IA
import { AgentesRoutes } from "@/modules/agentes/routes.tsx";

//ECO (asistente)
import { EcoRoutes } from "@/modules/core/eco/routes.tsx";

//DOCUMENTACION
import { SOPRoutes } from "@/modules/gestion_organizacional/sop/routes.tsx"
import { ProyectosRoutes } from "@/modules/gestion_organizacional/proyectos/routes.tsx";

//INTERNAL
import { ProspeccionRoutes } from "@/modules/internal/prospeccion/routes.tsx";

import VisorPage from "../reports/client/visor.tsx";
import ExplorerPage from "../reports/admin/explorer.tsx";
import ConnectionManager from "../reports/admin/manager.tsx";
import BuilderPage from "../reports/admin/builder.tsx";
import { PeriodosContablesRoutes } from "@/modules/contabilidad/periodo_contable/routes.tsx";

const PrivateRoutes = () => {
  return (
    <Route element={<ProtectedRoute />}>
       <Route path="/report" element={<VisorPage />} />
       <Route path="/report/builder" element={<BuilderPage />} />
       <Route path="/report/explorer" element={<ExplorerPage />} />
       <Route path="/report/connections" element={<ConnectionManager />} />
      {/** Rutas con autenticación pero SIN DashboardLayout */}
      {MarcacionRoutes()}

      <Route element={<DashboardLayout />}>
      <Route path="/dashboard" element={<DashboardPage />} />
      {/**SUB DASHBOARD   */}
      <Route path="/dashboard/inventario" element={<InventarioSubDashPage />} />

      {/**CONFIGURACION   */}

      {GestionModularRoutes()}
      {GestionCompanyRoutes()}
      {TercerosRoutes()}   
      {SeguridadRoutes()}
      {ComprobantesRoutes()}
      {EstructuraFisicaRoutes()}
      {NotificacionesRoutes()}
      {ParametrosGeneralesRoutes()}

      {/* INVENTARIO - SOPORTE*/}
      
      {BodegasRoutes()}
      {ArticulosRoutes()}
      {CatalogosRoutes()}
      {EntradasRoutes()}
      {TrasladosRoutes()}
      {BajasRoutes()}
      {KardexRoutes()}

      {/** RR HH */}
      {PuntosMarcacionRoutes()}
      {HorariosRoutes()}
      {KardexAsistenciaRoutes()}
      {ReportesAsistenciaRoutes()}


      {/* GESTIONES - SOPORTE*/} 
      {GestionesRoutes()}

      {/** INTERNAL / AGENTES */}
      {ProspeccionRoutes()}
      
      {/** CONTABILIDAD */}
      {CentrosCostoRoutes()}
      {CuentasRoutes()}
      {AñosFiscalesRoutes()}
      {PeriodosContablesRoutes()}

      {/*COMPRAS*/}
      {OrdenesCompraRoutes()}

      {/*ventas*/}
      {FiadosRoutes()}
      {PedidosRoutes()}
      {OrdenesRoutes()}

      {/** ESPACIO COMERCIAL */}
      {EspacioComercialRoutes()}

      {/** AGENTES IA */}
      {AgentesRoutes()}

      {/** ECO (asistente) */}
      {EcoRoutes()}

      {/**DOCUMENTACION */}
      {SOPRoutes()}
      {ProyectosRoutes()}

      {/** BUSINESS */}
       {/**module management  {ManagementRoutes()} */}

    </Route>
    </Route>
  );
};

export default PrivateRoutes;