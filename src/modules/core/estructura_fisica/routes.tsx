
import { Route } from 'react-router-dom'

import SearchMesasPage from "./pages/searchMesas";
import NewMesaPage from "./pages/newMesaPage";

export const EstructuraFisicaRoutes = () => {
    return (
        <>
            <Route>
                /**RUTAS DE MESAS (Estructura Física) */
                <Route path="/config/estructura-fisica" element={<SearchMesasPage />} />
                <Route path="/config/estructura-fisica/nueva" element={<NewMesaPage />} />
                <Route path="/config/estructura-fisica/:id" element={<NewMesaPage />} />
            </Route>
        </>
    )
}
