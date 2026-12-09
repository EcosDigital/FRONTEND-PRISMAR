
import { Route } from 'react-router-dom'

import SearchComprobantePage from "./pages/searchComprobante.tsx";
import ComprobantePage from "./pages/newComprobantes.tsx";

export const ComprobantesRoutes = () => {
    return (
        <> 
            <Route>
                /***RUTA GESTION DE COMPROBANTES */
                <Route path="/config/search-comprobantes" element={<SearchComprobantePage />} />
                <Route path="/config/new-comprobante" element={<ComprobantePage />} />
                <Route path="/config/update-comprobante/:id" element={<ComprobantePage />} />
            </Route>
        </>
    )
}