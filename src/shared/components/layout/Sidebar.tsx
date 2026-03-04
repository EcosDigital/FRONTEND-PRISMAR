import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../../context/ThemeContext';
import { useModule } from '../../context/ModuleContext';
import { getThemeClasses } from '../../utils/themes';
import Logo from '../ui/Logo';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  currentPath: string;
  onNavigate: (path: string) => void;
}

export interface SidebarItem {
  id: number;
  title: string;
  icon?: any;
  path?: string;
  children?: SidebarItem[];
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle, currentPath, onNavigate }) => {
  const { theme } = useTheme();
  const { opcionesMenu, moduloActivo, loading } = useModule();
  const themeClasses = getThemeClasses(theme);
  const [expandedItems, setExpandedItems] = useState<number[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const [isCollapsedState, setIsCollapsedState] = useState(collapsed);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setIsCollapsedState(true);
      } else {
        setIsCollapsedState(collapsed);
      }
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [collapsed]);

  useEffect(() => {
    if (!isMobile) {
      setIsCollapsedState(collapsed);
    }
  }, [collapsed, isMobile]);

  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      .sidebar-scroll::-webkit-scrollbar {
        width: 5px;
      }
      
      .sidebar-scroll::-webkit-scrollbar-track {
        background: transparent;
      }
      
      .sidebar-scroll::-webkit-scrollbar-thumb {
        background: rgba(156, 163, 175, 0.2);
        border-radius: 8px;
        transition: background 0.3s ease;
      }
      
      .sidebar-scroll::-webkit-scrollbar-thumb:hover {
        background: rgba(156, 163, 175, 0.4);
      }
      
      .dark .sidebar-scroll::-webkit-scrollbar-thumb {
        background: rgba(75, 85, 99, 0.3);
      }
      
      .dark .sidebar-scroll::-webkit-scrollbar-thumb:hover {
        background: rgba(75, 85, 99, 0.5);
      }
      
      .sidebar-scroll {
        scrollbar-width: thin;
        scrollbar-color: rgba(156, 163, 175, 0.2) transparent;
      }
      
      .dark .sidebar-scroll {
        scrollbar-color: rgba(75, 85, 99, 0.3) transparent;
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Función de acordeón: cierra otros del mismo nivel cuando se abre uno
  const toggleExpanded = (itemId: number, level: number = 0) => {
    setExpandedItems(prev => {
      const isCurrentlyExpanded = prev.includes(itemId);
      
      if (isCurrentlyExpanded) {
        // Si ya está expandido, solo cerrarlo
        return prev.filter(id => id !== itemId);
      } else {
        // Si no está expandido, cerrar otros del mismo nivel y abrir este
        if (level === 0) {
          // Nivel 0: cerrar todos los de nivel 0 y abrir este
          const level0Items = opcionesMenu.map(item => item.id);
          const nonLevel0 = prev.filter(id => !level0Items.includes(id));
          return [...nonLevel0, itemId];
        } else {
          // Niveles inferiores: solo agregar
          return [...prev, itemId];
        }
      }
    });
  };

  const handleToggle = () => {
    if (!isMobile) {
      onToggle();
    } else {
      setIsCollapsedState(!isCollapsedState);
    }
  };

  const handleItemClick = (item: SidebarItem, level: number = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const hasPath = item.path && item.path.trim() !== '';
    
    // Si tiene children, siempre expandir/colapsar
    if (hasChildren) {
      toggleExpanded(item.id, level);
      return;
    }
    
    // Si NO tiene children y tiene path, navegar
    if (hasPath) {
      onNavigate(item.path);
      if (isMobile && !isCollapsedState) {
        setIsCollapsedState(true);
      }
    }
  };

  const renderSidebarItem = (
    item: SidebarItem, 
    level: number = 0, 
    isLastChild: boolean = false
  ) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.id);
    const isActive = currentPath === item.path;
    const Icon = item.icon;
    const hasIcon = !!Icon;

    // Estilos según nivel con mejor espaciado
    const iconSize = level === 0 ? 'w-5 h-5' : level === 1 ? 'w-4 h-4' : 'w-3.5 h-3.5';
    const itemStyles = level === 0
      ? 'py-2.5 px-3'
      : level === 1
      ? 'py-2 px-3 text-sm'
      : 'py-1.5 px-3 text-xs';
    
    // Margen izquierdo mejorado con más espacio
    const baseLeftPosition = level === 0 ? 0 : level === 1 ? 28 : 48;
    
    // Colores para las líneas según el tema
    const lineColors = theme === 'warm' 
      ? {
          vertical: 'border-orange-300/60 dark:border-orange-600/40',
          horizontal: 'border-orange-300/60 dark:border-orange-600/40',
          glow: 'shadow-orange-400/20 dark:shadow-orange-500/30',
          dot: 'bg-orange-500'
        }
      : {
          vertical: 'border-gray-300 dark:border-gray-600',
          horizontal: 'border-gray-300 dark:border-gray-600',
          glow: 'shadow-gray-400/20 dark:shadow-gray-500/30',
          dot: 'bg-blue-500'
        };

    return (
      <motion.div
        key={item.id}
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.15 }}
        className="relative"
        style={{
          marginLeft: level > 0 ? `${baseLeftPosition}px` : '0'
        }}
      >
        {/* Sistema de líneas de conexión MEJORADO */}
        {level > 0 && (
          <>
            {/* Línea vertical principal - conecta todos los hermanos */}
            {!isLastChild && (
              <motion.div 
                className={`absolute top-0 w-[2px] border-l-2 ${lineColors.vertical} transition-colors duration-300`}
                style={{
                  left: '-16px',
                  height: 'calc(100% + 8px)',
                  zIndex: 1
                }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.3, delay: 0.05 }}
              />
            )}
            
            {/* Línea vertical corta - solo para este item */}
            <div 
              className={`absolute w-[2px] border-l-2 ${lineColors.vertical} transition-colors duration-300`}
              style={{
                left: '-16px',
                top: 0,
                height: '24px',
                zIndex: 1
              }}
            />
            
            {/* Línea horizontal - conecta la vertical con el item */}
            <motion.div 
              className={`absolute h-[2px] border-t-2 ${lineColors.horizontal} transition-colors duration-300`}
              style={{
                left: '-16px',
                top: '22px',
                width: '20px',
                zIndex: 1
              }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.25, delay: 0.1 }}
            />
            
            {/* Punto de conexión circular mejorado */}
            <motion.div 
              className={`absolute rounded-full border-2 transition-all duration-300 ${
                isActive 
                  ? `${lineColors.dot} border-white/30 shadow-lg` 
                  : `bg-white dark:bg-gray-800 ${lineColors.vertical} ${lineColors.glow}`
              }`}
              style={{
                left: '-20px',
                top: '18px',
                width: isActive ? '10px' : '8px',
                height: isActive ? '10px' : '8px',
                zIndex: 2,
                ...(isActive && {
                  boxShadow: theme === 'warm' 
                    ? '0 4px 12px rgba(251, 146, 60, 0.5)' 
                    : '0 4px 12px rgba(59, 130, 246, 0.5)'
                })
              }}
              whileHover={{ scale: 1.3 }}
              transition={{ duration: 0.15 }}
            />
          </>
        )}

        {/* Líneas para funciones padre (nivel 0) que tienen children */}
        {level === 0 && hasChildren && (
          <div className="absolute left-3 top-10 bottom-0 w-[2px]">
            {isExpanded && (
              <motion.div
                className={`absolute w-full ${lineColors.vertical} border-l-2`}
                style={{
                  height: 'calc(100% - 10px)',
                  zIndex: 0
                }}
                initial={{ scaleY: 0, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                exit={{ scaleY: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
              />
            )}
          </div>
        )}

        {/* Botón del item con mejor diseño */}
        <motion.button
          onClick={() => handleItemClick(item, level)}
          className={`
            w-full flex items-center gap-3 rounded-lg transition-all duration-200 relative group
            ${itemStyles}
            ${isActive 
              ? `bg-gradient-to-r ${themeClasses.primary} text-white shadow-lg font-medium`
              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100/80 dark:hover:bg-gray-700/50'
            }
            ${level === 0 ? 'font-semibold' : ''}
          `}
          whileHover={{ x: 2 }}
          whileTap={{ scale: 0.98 }}
        >
          {/* Barra lateral indicadora para items activos de nivel 0 */}
          {level === 0 && isActive && (
            <motion.div
              className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full ${
                theme === 'warm' ? 'bg-orange-600' : 'bg-blue-600'
              }`}
              layoutId="activeIndicator"
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              exit={{ scaleY: 0 }}
              transition={{ duration: 0.2 }}
            />
          )}

          {/* Icono */}
          {hasIcon && (
            <Icon className={`${iconSize} flex-shrink-0 ${
              isActive ? 'text-white' : 'text-gray-500 dark:text-gray-400'
            }`} />
          )}
          
          {/* Título y chevron */}
          <AnimatePresence>
            {!isCollapsedState && (
              <motion.div
                className="flex items-center justify-between flex-1 overflow-hidden"
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.2 }}
              >
                <span className="truncate flex-1 text-left">
                  {item.title}
                </span>
                
                {hasChildren && (
                  <motion.div
                    animate={{ rotate: isExpanded ? 90 : 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex-shrink-0 ml-2 p-1 rounded ${
                      isActive ? 'bg-white/10' : 'hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    <ChevronRightIcon className={`w-4 h-4 ${
                      isActive ? 'text-white/80' : 'text-gray-400 dark:text-gray-500'
                    }`} />
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Indicador para sidebar colapsado */}
          {isCollapsedState && isActive && (
            <motion.div
              className={`absolute right-0 top-1/2 -translate-y-1/2 w-1 h-10 rounded-l-full ${
                theme === 'warm' ? 'bg-orange-500' : 'bg-blue-500'
              }`}
              layoutId="collapsedIndicator"
            />
          )}
        </motion.button>

        {/* Children recursivos con mejor espaciado */}
        <AnimatePresence>
          {hasChildren && isExpanded && !isCollapsedState && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="mt-1 space-y-1">
                {item.children?.map((child, index) => 
                  renderSidebarItem(
                    child, 
                    level + 1, 
                    index === (item.children?.length || 0) - 1
                  )
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  return (
    <>
      <motion.aside
        className={`
          fixed top-0 left-0 h-screen flex flex-col shadow-2xl border-r z-40
          ${theme === 'warm'
            ? 'bg-gradient-to-b from-white via-orange-50/30 to-white dark:from-gray-800 dark:via-orange-900/10 dark:to-gray-800 border-gray-200/40 dark:border-gray-700/40'
            : 'bg-white dark:bg-gray-800 border-gray-200/50 dark:border-gray-700/50'
          }
        `}
        animate={{ width: isCollapsedState ? '5rem' : '17.5rem' }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
      >
        {/* Header */}
        <div className="p-3 border-b border-gray-200/30 dark:border-gray-700/30 flex-shrink-0 relative z-10">
          <div className="flex items-center justify-between">
            <AnimatePresence>
              {!isCollapsedState && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Logo showText={true} />
                </motion.div>
              )}
            </AnimatePresence>

            {isCollapsedState && (
              <div className="flex justify-center w-full">
                <Logo showText={false} />
              </div>
            )}
          </div>

          {/* Botón toggle */}
          <motion.button
            onClick={handleToggle}
            className={`
              absolute -right-3 top-5 rounded-full p-1 shadow-lg hover:shadow-xl z-50 transition-all duration-200
              ${theme === 'warm'
                ? 'bg-gradient-to-br from-orange-100 to-yellow-100 dark:from-orange-900/30 dark:to-yellow-900/20 border border-orange-300/50 dark:border-orange-700/40 hover:from-orange-200 hover:to-yellow-200 dark:hover:from-orange-900/50 dark:hover:to-yellow-900/30'
                : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }
            `}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
          >
            <motion.div
              animate={{ rotate: isCollapsedState ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronRightIcon className={`
                w-4 h-4
                ${theme === 'warm'
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-gray-600 dark:text-gray-400'
                }
              `} />
            </motion.div>
          </motion.button>
        </div>

        {/* Badge del módulo activo */}
        {moduloActivo && !isCollapsedState && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`
              mx-3 mt-3 p-2.5 rounded-lg border
              ${theme === 'warm'
                ? 'bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-900/50'
                : 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/50'
              }
            `}
          >
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                theme === 'warm' ? 'bg-orange-500' : 'bg-blue-500'
              }`} />
              <div className="flex-1 min-w-0">
                <p className={`text-[10px] font-medium uppercase tracking-wide ${
                  theme === 'warm' 
                    ? 'text-orange-600 dark:text-orange-400' 
                    : 'text-blue-600 dark:text-blue-400'
                }`}>
                  Módulo activo
                </p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                  {moduloActivo.nombre}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden p-3 sidebar-scroll relative z-10">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className={`w-8 h-8 rounded-full border-2 border-t-transparent animate-spin ${
                theme === 'warm' ? 'border-orange-500' : 'border-blue-500'
              }`} />
            </div>
          ) : opcionesMenu.length === 0 ? (
            <AnimatePresence>
              {!isCollapsedState && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center h-full text-center p-4"
                >
                  <div className={`w-16 h-16 rounded-xl ${
                    theme === 'warm' 
                      ? 'bg-orange-100 dark:bg-orange-900/20' 
                      : 'bg-blue-100 dark:bg-blue-900/20'
                  } flex items-center justify-center mb-3`}>
                    <svg className={`w-8 h-8 ${
                      theme === 'warm' ? 'text-orange-500' : 'text-blue-500'
                    }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Sin opciones disponibles
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Selecciona un módulo en el header
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          ) : (
            <div className="space-y-1">
              {opcionesMenu.map((item, index) => 
                renderSidebarItem(item, 0, index === opcionesMenu.length - 1)
              )}
            </div>
          )}
        </nav>

        {/* Footer */}
        {!isCollapsedState && (
          <motion.div
            className={`
              p-3 border-t flex-shrink-0 relative z-10
              ${theme === 'warm'
                ? 'border-orange-200/30 dark:border-orange-900/30 bg-gradient-to-t from-orange-50/40 to-transparent dark:from-orange-900/10 dark:to-transparent'
                : 'border-gray-200/30 dark:border-gray-700/30'
              }
            `}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
          >
            <div className="text-center space-y-0.5">
              <p className={`
                text-xs font-semibold
                ${theme === 'warm'
                  ? 'text-orange-700 dark:text-orange-300'
                  : 'text-gray-800 dark:text-gray-200'
                }
              `}>
                EcoDigital
              </p>
              <p className={`
                text-[10px]
                ${theme === 'warm'
                  ? 'text-orange-600/60 dark:text-orange-400/60'
                  : 'text-gray-500 dark:text-gray-500'
                }
              `}>v2.0</p>
            </div>
          </motion.div>
        )}
      </motion.aside>

      {/* Overlay para mobile */}
      <div
        className="fixed inset-0 bg-black/15 backdrop-blur-sm z-30 md:hidden"
        style={{
          opacity: !isCollapsedState && isMobile ? 1 : 0,
          pointerEvents: !isCollapsedState && isMobile ? 'auto' : 'none',
          transition: 'opacity 0.3s ease'
        }}
        onClick={() => setIsCollapsedState(true)}
      />
    </>
  );
};

export default Sidebar;