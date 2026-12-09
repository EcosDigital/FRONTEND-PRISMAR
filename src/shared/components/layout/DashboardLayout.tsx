import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import CopilotWidget from './CopilotWidget';
import PermisoNotificaciones from '../../../modules/core/notificaciones/components/PermisoNotificaciones';
import AvisoNotificacion from '../../../modules/core/notificaciones/components/AvisoNotificacion';

/**
 * DashboardLayout
 *
 * Estructura:
 *  Navbar fija de ancho completo (h-16) arriba de todo.
 *  Debajo: Sidebar fijo a la izquierda + contenido principal.
 *
 * Breakpoints:
 *  📱 Móvil  <768px  → Sidebar como drawer (fuera de pantalla hasta abrirlo con el botón del Header), contenido 100% ancho, sin margen
 *  📲 Tablet ≥768px  → Sidebar visible colapsado (80px), margen ml-20
 *  💻 Desktop ≥1024px → Sidebar expandido (216px) o colapsado (80px)
 *
 * Tema claro/oscuro: manejado por ThemeContext (clase `dark` en <html>), soportado en toda la app.
 */
const DashboardLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const esHome = location.pathname === '/dashboard';

  // al entrar al home el menú se retrae (el usuario puede abrirlo después)
  useEffect(() => {
    if (esHome) setSidebarCollapsed(true);
  }, [esHome]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleNavigate = (path: string) => {
    navigate(path);
  };

  /**
   * Margen izquierdo del área principal:
   *  - Móvil (<768px)   → sin margen (sidebar no existe en DOM visual)
   *  - Tablet (768–1023) → ml-20 (sidebar colapsado fijo 80px)
   *  - Desktop (≥1024)  → ml-20 colapsado | ml-[13.5rem] expandido
   */
  const mainMargin = isMobile
    ? 'ml-0'
    : sidebarCollapsed
    ? 'ml-20'
    : 'ml-[13.5rem]';

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-gray-950">
      {/* Navbar fija de ancho completo */}
      <Header onOpenMenu={() => setMobileMenuOpen(true)} />

      <div className="flex pt-16">
        {/*
          Sidebar: en móvil es un drawer controlado por mobileMenuOpen (se abre desde
          el botón hamburguesa del Header). En tablet/desktop se muestra normalmente
          (fixed, debajo del navbar), con su propio colapsado en íconos.
        */}
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          currentPath={location.pathname}
          onNavigate={handleNavigate}
          mobileOpen={mobileMenuOpen}
          onMobileClose={() => setMobileMenuOpen(false)}
        />

        {/* Área principal */}
        <div
          className={`
            flex flex-col flex-1 min-w-0 min-h-[calc(100vh-4rem)]
            transition-all duration-300 ease-in-out
            ${mainMargin}
          `}
        >
          <main className="flex-1 relative bg-gradient-to-br from-slate-100 via-gray-100 to-slate-200 dark:from-slate-950 dark:via-gray-950 dark:to-slate-900">

            {/* Textura diagonal sutil */}
            <div
              className="absolute inset-0 opacity-[0.025] pointer-events-none"
              style={{
                backgroundImage: `repeating-linear-gradient(
                  45deg,
                  transparent,
                  transparent 10px,
                  currentColor 10px,
                  currentColor 11px
                )`,
              }}
            />

            {/* Vignette */}
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-br from-transparent via-transparent to-slate-300/20 dark:to-black/30" />

            {/* Contenedor de contenido */}
            <div className={`relative z-10 ${esHome ? '' : 'p-4 sm:p-6 lg:p-8'}`}>
              <div
                className={`
                  bg-white dark:bg-gray-900
                  ${esHome
                    ? 'min-h-[calc(100vh-4rem)]'
                    : `rounded-xl
                  shadow-xl shadow-gray-900/10 dark:shadow-black/30
                  border border-gray-200/60 dark:border-gray-800/60
                  p-4 sm:p-6 lg:p-8
                  min-h-[calc(100vh-8rem)]`}
                `}
              >
                <Outlet />
              </div>
            </div>
          </main>
        </div>
      </div>

      <PermisoNotificaciones />
      <AvisoNotificacion />
      {/* el asistente ya vive en el dashboard y en /eco */}
      {!["/dashboard", "/eco"].includes(location.pathname) && <CopilotWidget />}
    </div>
  );
};

export default DashboardLayout;