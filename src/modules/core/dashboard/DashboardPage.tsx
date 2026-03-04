import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ChartBarIcon, 
  UsersIcon, 
  CurrencyDollarIcon, 
  ShoppingCartIcon,
  ArrowTrendingUpIcon,
  CalendarIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import StatsCard from '../../../shared/components/dashboard/StatsCard';
import Card from '../../../shared/components/ui/Card';
import { useTheme } from '../../../shared/context/ThemeContext';
import { getThemeClasses } from '../../../shared/utils/themes';

/**
 * Dashboard - Solo el contenido principal
 * 
 * IMPORTANTE: Este componente ya NO incluye Sidebar ni Header
 * porque están en DashboardLayout como layout persistente
 */
const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const themeClasses = getThemeClasses(theme);

  const handleNavigate = (path: string) => {
    navigate(path);
  };

  const statsData = [
    {
      title: 'Ventas Totales',
      value: '$124,592',
      change: '+12% vs mes anterior',
      changeType: 'positive' as const,
      icon: CurrencyDollarIcon,
      description: 'Últimos 30 días'
    },
    {
      title: 'Usuarios Activos',
      value: '2,847',
      change: '+3% vs semana anterior',
      changeType: 'positive' as const,
      icon: UsersIcon,
      description: 'Usuarios únicos'
    },
    {
      title: 'Órdenes',
      value: '1,423',
      change: '-2% vs mes anterior',
      changeType: 'negative' as const,
      icon: ShoppingCartIcon,
      description: 'Órdenes procesadas'
    },
    {
      title: 'Tasa de Conversión',
      value: '3.24%',
      change: '+0.5% vs mes anterior',
      changeType: 'positive' as const,
      icon: ArrowTrendingUpIcon,
      description: 'Promedio mensual'
    }
  ];

  const recentActivities = [
    {
      id: 1,
      title: 'Nueva orden procesada',
      description: 'Orden #12345 por $299.99',
      time: 'Hace 5 min',
      type: 'order'
    },
    {
      id: 2,
      title: 'Usuario registrado',
      description: 'juan.perez@example.com se ha registrado',
      time: 'Hace 15 min',
      type: 'user'
    },
    {
      id: 3,
      title: 'Pago procesado',
      description: 'Pago de $1,299.99 confirmado',
      time: 'Hace 30 min',
      type: 'payment'
    },
    {
      id: 4,
      title: 'Producto actualizado',
      description: 'Producto "Widget Pro" actualizado',
      time: 'Hace 1 hora',
      type: 'product'
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Welcome Section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1 text-sm sm:text-base">
            Bienvenido de vuelta. Aquí tienes un resumen de tu actividad.
          </p>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="flex items-center"
        >
          <CalendarIcon className="w-5 h-5 text-gray-400 mr-2" />
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {new Date().toLocaleDateString('es-ES', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </span>
        </motion.div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-6">
        {statsData.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + index * 0.1 }}
          >
            <StatsCard {...stat} />
          </motion.div>
        ))}
      </div>

      {/* Charts and Activity Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 lg:gap-6">
        {/* Chart Card */}
        <motion.div
          className="xl:col-span-2"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-3">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
                Ventas por Mes
              </h3>
              <div className="flex space-x-2">
                <button className={`px-3 py-1 text-xs rounded-full ${themeClasses.primaryBg} ${themeClasses.primaryText} font-medium`}>
                  6M
                </button>
                <button className="px-3 py-1 text-xs rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                  1A
                </button>
              </div>
            </div>
            
            {/* Simulated Chart Area */}
            <div className="h-64 sm:h-80 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex items-center justify-center">
              <div className="text-center px-4">
                <ChartBarIcon className={`w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 ${themeClasses.primaryText} opacity-50`} />
                <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
                  Aquí se mostraría el gráfico de ventas
                </p>
                <p className="text-xs sm:text-sm text-gray-400 dark:text-gray-500 mt-2">
                  Integración con Chart.js o Recharts
                </p>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Activity Feed */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.7 }}
        >
          <Card className="p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-4 sm:mb-6">
              Actividad Reciente
            </h3>
            
            <div className="space-y-4">
              {recentActivities.map((activity, index) => (
                <motion.div
                  key={activity.id}
                  className="flex items-start space-x-3 pb-4 border-b border-gray-100 dark:border-gray-700 last:border-b-0 last:pb-0"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 + index * 0.1 }}
                >
                  <div className={`w-2 h-2 rounded-full ${themeClasses.primarySolid} mt-2`}></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {activity.title}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 break-words">
                      {activity.description}
                    </p>
                    <div className="flex items-center mt-1">
                      <ClockIcon className="w-3 h-3 text-gray-400 mr-1" />
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {activity.time}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
            
            <motion.button 
              className={`w-full mt-4 py-2 text-sm font-medium ${themeClasses.primaryText} hover:${themeClasses.primaryBg} rounded-lg transition-colors`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Ver toda la actividad
            </motion.button>
          </Card>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9 }}
      >
        <Card className="p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-4 sm:mb-6">
            Acciones Rápidas
          </h3>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { title: 'Nueva Venta', icon: CurrencyDollarIcon, path: '/ventas/nueva' },
              { title: 'Agregar Usuario', icon: UsersIcon, path: '/usuarios/nuevo' },
              { title: 'Ver Reportes', icon: ChartBarIcon, path: '/reportes' },
              { title: 'Configuración', icon: ArrowTrendingUpIcon, path: '/configuracion' }
            ].map((action, index) => (
              <motion.button
                key={action.title}
                onClick={() => handleNavigate(action.path)}
                className="p-3 sm:p-4 text-center bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 + index * 0.1 }}
              >
                <action.icon className={`w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-2 ${themeClasses.primaryText} group-hover:scale-110 transition-transform`} />
                <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-white">
                  {action.title}
                </p>
              </motion.button>
            ))}
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;