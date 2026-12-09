import { Route } from "react-router-dom";

import SearchPedidosPage from "./pages/searchPedidos.tsx";
import PedidoDetallePage from "./pages/pedidoDetallePage.tsx";

export const PedidosRoutes = () => {
  return (
    <>
      <Route>
        {/** RUTAS PEDIDOS DE DOMICILIO */}
        <Route path="/ventas/search-pedidos" element={<SearchPedidosPage />} />
        <Route path="/ventas/pedidos/:id" element={<PedidoDetallePage />} />
      </Route>
    </>
  );
};
