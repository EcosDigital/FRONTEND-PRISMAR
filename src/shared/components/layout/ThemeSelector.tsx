import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { Theme } from '../../types';
import { getThemeClasses } from '../../utils/themes';

const ThemeSelector: React.FC = () => {
  const { theme, setTheme } = useTheme();

  const themes: { key: Theme; name: string; description: string }[] = [
    { key: 'core', name: 'Core', description: 'Corporativo' },
    { key: 'sales', name: 'Ventas', description: 'Dinámico' },
    { key: 'documentation', name: 'Docs', description: 'Profesional' },
    { key: 'education', name: 'Educación', description: 'Amigable' }
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {themes.map((themeOption) => {
        const themeClasses = getThemeClasses(themeOption.key);
        const isActive = theme === themeOption.key;
        
        return (
          <motion.button
            key={themeOption.key}
            onClick={() => setTheme(themeOption.key)}
            className={`
              px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200
              ${isActive 
                ? `bg-gradient-to-r ${themeClasses.primary} text-white shadow-md` 
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }
            `}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <div className="text-center">
              <div>{themeOption.name}</div>
              <div className="opacity-75">{themeOption.description}</div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
};

export default ThemeSelector;