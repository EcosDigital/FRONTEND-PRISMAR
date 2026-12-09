import { Route } from 'react-router-dom'

import NuevaOrdenPage from "./pages/nuevaOrden";

export const OrdenesRoutes = () => {
    return (
        <>
            <Route>
                <Route path="/ventas/ordenes" element={<NuevaOrdenPage />} />
            </Route>
        </>
    )
}
