import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  HomeIcon, 
  ArrowLeftIcon,
  ExclamationTriangleIcon 
} from '@heroicons/react/24/outline';
import { useTheme } from '../../shared/context/ThemeContext';
import { getThemeClasses } from '../../shared/utils/themes';
import Card from '../../shared/components/ui/Card';

const NotFound: React.FC = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const themeClasses = getThemeClasses(theme);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl"
      >
        <Card className="p-8 sm:p-12 text-center">
          {/* Icono animado */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ 
              delay: 0.2,
              type: "spring",
              stiffness: 200,
              damping: 15
            }}
            className="flex justify-center mb-6"
          >
            <div className={`relative`}>
              <motion.div
                animate={{ 
                  rotate: [0, 10, -10, 10, 0],
                }}
                transition={{ 
                  duration: 0.5,
                  delay: 0.5,
                  repeat: Infinity,
                  repeatDelay: 3
                }}
              >
                <ExclamationTriangleIcon 
                  className={`w-24 h-24 ${themeClasses.primaryText}`} 
                />
              </motion.div>
            </div>
          </motion.div>

          {/* Código 404 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <h1 className={`text-8xl sm:text-9xl font-bold bg-gradient-to-r ${themeClasses.primary} bg-clip-text text-transparent mb-4`}>
              404
            </h1>
          </motion.div>

          {/* Título */}
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-3"
          >
            Página no encontrada
          </motion.h2>

          {/* Descripción */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-gray-600 dark:text-gray-400 mb-8 text-base sm:text-lg max-w-md mx-auto"
          >
            Lo sentimos, la página que buscas no existe o ha sido movida a otra ubicación.
          </motion.p>

          {/* Botones de acción */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            {/* Botón Volver atrás */}
            <motion.button
              onClick={() => navigate(-1)}
              className={`
                inline-flex items-center justify-center px-6 py-3 
                border-2 ${themeClasses.primary} ${themeClasses.primaryText}
                rounded-lg font-medium transition-all
                hover:bg-gray-50 dark:hover:bg-gray-800
              `}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeftIcon className="w-5 h-5 mr-2" />
              Volver atrás
            </motion.button>

            {/* Botón Ir al inicio */}
            <motion.button
              onClick={() => navigate('/dashboard')}
              className={`
                inline-flex items-center justify-center px-6 py-3 
                bg-gradient-to-r ${themeClasses.primary} 
                text-white rounded-lg font-medium 
                shadow-lg hover:shadow-xl transition-all
              `}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <HomeIcon className="w-5 h-5 mr-2" />
              Ir al inicio
            </motion.button>
          </motion.div>

          {/* Enlaces útiles */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700"
          >
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Enlaces útiles:
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <button
                onClick={() => navigate('/dashboard')}
                className={`${themeClasses.primaryText} hover:underline`}
              >
                Dashboard
              </button>
              <span className="text-gray-300 dark:text-gray-600">•</span>
              <button
                onClick={() => navigate('/ventas')}
                className={`${themeClasses.primaryText} hover:underline`}
              >
                Ventas
              </button>
              <span className="text-gray-300 dark:text-gray-600">•</span>
              <button
                onClick={() => navigate('/configuracion')}
                className={`${themeClasses.primaryText} hover:underline`}
              >
                Configuración
              </button>
            </div>
          </motion.div>
        </Card>
      </motion.div>
    </div>
  );
};

export default NotFound;