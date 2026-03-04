
import { Route } from 'react-router-dom'

import SearchTerceroPage from "./pages/searchTerceros";
import NewTerceroPage from "./pages/newTercero";

export const TercerosRoutes = () => {
    return (
        <> 
            <Route>
                /***RUTA GESTION DE TERCEROS */
                <Route path="/config/search-tercero" element={<SearchTerceroPage />} />
                <Route path="/config/new-tercero" element={<NewTerceroPage />} />
                <Route path="/config/update-tercero/:id" element={<NewTerceroPage />} />
                <Route path="/config/change-identity-tercero" element={<SearchTerceroPage />} />
            </Route>
        </>
    )
}