import { Route } from "react-router-dom"
import { VerifyAccessRoute } from "../shared/components/layout/ProtectedRoute";

import VerifyAccess from "../modules/core/auth/pages/VerifyAccess";

const TemporalRoutes = () => {
    return (
        <Route element={<VerifyAccessRoute />}>
            <Route path="/verify-access" element={<VerifyAccess />} />
        </Route>
    )
}

export default TemporalRoutes