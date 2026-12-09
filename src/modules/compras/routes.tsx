import { Route } from "react-router-dom";
import SearchOrdenesPage from "./pages/searchOrdenes.tsx";
import NewOrdenPage      from "./pages/newOrden.tsx";

export const OrdenesCompraRoutes = () => (
  <>
    <Route>
      <Route path="/compras/ordenes/search-orden-compra"          element={<SearchOrdenesPage />} />
      <Route path="/compras/ordenes/new-orden-compra"         element={<NewOrdenPage />} />
      <Route path="/compras/ordenes/update-orden-compra/:id"  element={<NewOrdenPage />} />
    </Route>
  </>
);