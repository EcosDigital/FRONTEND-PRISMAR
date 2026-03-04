import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';

/**
 * DashboardLayout - Layout persistente para todas las rutas protegidas
 * RESPONSIVE: Se adapta automáticamente a móvil y desktop
 * SOLO TAILWIND: Sin estilos CSS que interfieran con componentes
 */
const DashboardLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Detectar si estamos en móvil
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

  // Calcular el margen izquierdo basado en el estado del sidebar
  const getMainMargin = () => {
    if (isMobile) {
      return 'ml-20';
    }
    return sidebarCollapsed ? 'ml-20' : 'ml-[17.5rem]';
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar - Fixed position */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        currentPath={location.pathname}
        onNavigate={handleNavigate}
      />

      {/* Main Area - Se mueve con el sidebar */}
      <div
        className={`flex flex-col flex-1 transition-all duration-300 ease-in-out ${getMainMargin()}`}
      >
        {/* Header */}
        <Header />

        {/* Content Area - Fondo con textura y profundidad */}
        <main className="flex-1 overflow-y-auto relative bg-gradient-to-br from-slate-100 via-gray-100 to-slate-200 dark:from-slate-950 dark:via-gray-950 dark:to-slate-900">
          {/* Patrón de textura diagonal */}
          <div 
            className="absolute inset-0 opacity-[0.03] dark:opacity-[0.04] pointer-events-none"
            style={{
              backgroundImage: `repeating-linear-gradient(
                45deg,
                transparent,
                transparent 10px,
                currentColor 10px,
                currentColor 11px
              )`
            }}
          />

          {/* Vignette sutil en los bordes */}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-br from-transparent via-transparent to-slate-300/20 dark:to-black/30" />

          {/* Contenedor principal con padding */}
          <div className="relative z-10 h-full p-4 sm:p-6 lg:p-8">
            {/* Card contenedor con elevación - AQUÍ va el contenido */}
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl shadow-gray-900/10 dark:shadow-black/30 border border-gray-200/60 dark:border-gray-800/60 p-6 sm:p-8 lg:p-10 min-h-[calc(100vh-12rem)] backdrop-blur-sm">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;