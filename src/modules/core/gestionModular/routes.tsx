import SearchProductsPage from './pages/searchProducts'
import NewProductPage from './pages/newProduct'

import SearchCategoryPage from './pages/searchCategory'
import NewCategoryPage from './pages/newCategory'

import SearchModulePage from './pages/searchModuls'
import NewModulePage from './pages/newModul'

import NewFuncionPage from "./pages/newFunciones";
import SearchFuncionPage from "./pages/searchFunciones";
import SubFuncionesPage from "./pages/Subfunciones";
import InstalarModulosPage from "./pages/InstalarModulos";

import { Route } from 'react-router-dom'

export const GestionModularRoutes = () => {
    return (
        <>
            <Route>
                /**RUTAS DEL PRODUCT SOFTWARE */
                <Route path="/config/search-product" element={<SearchProductsPage />} />
                <Route path="/config/new-product" element={<NewProductPage />} />
                <Route path="/config/update-product/:id" element={<NewProductPage />} />
                /**RUTAS CATEGORY OF PRODUCT SOFTWARE */
                <Route path="/config/search-category" element={<SearchCategoryPage />} />
                <Route path="/config/new-category" element={<NewCategoryPage />} />
                <Route path="/config/update-category/:id" element={<NewCategoryPage />} />
                 /**RUTAS DEL MODULO (MODULOS DE SOFTWARE) */
                <Route path="/config/search-module" element={<SearchModulePage/>} />
                <Route path="/config/new-module" element={<NewModulePage/>} />
                <Route path="/config/update-module/:id" element={<NewModulePage/>} />
                 /**RUTAS DEL MODULO (FUNCIONES Y DETALLES DE MODULOS DE SOFTWARE) */
                <Route path="/config/search-funciones" element={<SearchFuncionPage/>} />
                <Route path="/config/new-funcion" element={<NewFuncionPage/>} />
                <Route path="/config/update-funcion/:id" element={<NewFuncionPage/>} />
                <Route path="/config/subfuncions/:id" element={<SubFuncionesPage/>} />
                 /**INSTALAR MODULOS EN EL TENANT ACTUAL */
                <Route path="/config/instalar-modulos" element={<InstalarModulosPage/>} />
            </Route>
        </>
    )
}