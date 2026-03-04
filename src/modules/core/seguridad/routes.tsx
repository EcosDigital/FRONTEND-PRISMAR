
import { Route } from 'react-router-dom'

import RolesPage from "./pages/roles";
import ConfigRolesPage from "./pages/confingRoles";
import SearchUserPage from "./pages/searchUser";
import NewUserPage from "./pages/newUser";

export const SeguridadRoutes = () => {
    return (
        <>
            <Route>
                /**RUTAS DE ROLES */
                <Route path="/config/search-roles" element={<RolesPage />} />
                <Route path="/config/config-roles" element={<ConfigRolesPage />} />
                <Route path="/config/search-user" element={<SearchUserPage />} />
                <Route path="/config/new-user" element={<NewUserPage />} />
                <Route path="/config/update-user/:id" element={<NewUserPage />} />
            </Route>
        </>
    )
}