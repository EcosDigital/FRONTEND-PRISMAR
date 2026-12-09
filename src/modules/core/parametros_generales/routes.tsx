import { Route } from 'react-router-dom'

import ParametrosGeneralesPage from "./pages/parametrosGeneralesPage";

export const ParametrosGeneralesRoutes = () => {
    return (
        <>
            <Route>
                {/* RUTAS DE PARÁMETROS GENERALES */}
                <Route path="/config/parametros-generales" element={<ParametrosGeneralesPage />} />
            </Route>
        </>
    )
}
