import { Route } from 'react-router-dom'

import EnviarNotificacionPage from "./pages/enviarNotificacionPage";

export const NotificacionesRoutes = () => {
    return (
        <>
            <Route>
                {/* RUTAS DE NOTIFICACIONES (panel de envío) */}
                <Route path="/config/notificaciones" element={<EnviarNotificacionPage />} />
            </Route>
        </>
    )
}
