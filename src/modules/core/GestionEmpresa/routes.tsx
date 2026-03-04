import { Route } from "react-router-dom"

import SearchEmpresaPage from "./pages/searchEmpresa";
import NewEmpresaPage from "./pages/NewEmpresaPage";

import SearchSedePage from "./pages/searchSede";
import NewSedePage from "./pages/NewSedePage";


export const GestionCompanyRoutes = () => {
    return (
        <>
            <Route>
                <Route path="/config/search-company" element={<SearchEmpresaPage />} />
                 <Route path="/config/new-company" element={<NewEmpresaPage />} />
                 <Route path="/config/update-company/:id" element={<NewEmpresaPage />} />

                
                <Route path="/config/search-sedes" element={<SearchSedePage />} />
                <Route path="/config/new-sede" element={<NewSedePage />} />
                <Route path="/config/update-sede/:id" element={<NewSedePage />} />

            </Route>
        </>
    )
}