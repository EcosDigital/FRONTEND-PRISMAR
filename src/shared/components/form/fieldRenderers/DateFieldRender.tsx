import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircleIcon, CalendarIcon } from '@heroicons/react/24/outline';
import { DateFieldConfig, FieldRendererProps } from '../../../types/formBuilder';

interface DateFieldRendererProps extends FieldRendererProps {
  config: DateFieldConfig;
}

export const DateFieldRenderer: React.FC<DateFieldRendererProps> = ({
  config,
  register,
  error,
  isSubmitting,
  formMethods,
}) => {
  const { watch } = formMethods;
  const fieldValue = watch(config.name);

  // Determinar el estado visual del campo
  const fieldStatus = useMemo(() => {
    if (error) return 'error';
    if (fieldValue && !error) return 'success';
    return 'default';
  }, [error, fieldValue]);

  // Clases CSS según el estado
  const fieldClasses = useMemo(() => {
    const base = 'w-full px-4 py-3 rounded-lg transition-all duration-200 outline-none text-sm font-medium placeholder:text-gray-400 dark:placeholder:text-gray-500 placeholder:font-normal';
    
    const statusClasses = {
      error: 'bg-white dark:bg-gray-900 border-2 border-red-400 dark:border-red-500 text-gray-900 dark:text-white focus:border-red-500 dark:focus:border-red-400 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30',
      success: 'bg-white dark:bg-gray-900 border-2 border-green-400 dark:border-green-500 text-gray-900 dark:text-white focus:border-green-500 dark:focus:border-green-400 focus:ring-2 focus:ring-green-200 dark:focus:ring-green-900/30',
      default: 'bg-white dark:bg-gray-900 border-2 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:border-gray-400 dark:hover:border-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/30',
    };

    return `${base} ${statusClasses[fieldStatus]}`;
  }, [fieldStatus]);

  // Construir las reglas de validación
  const validationRules = useMemo(() => {
    const rules: any = {};

    if (config.required) {
      rules.required = typeof config.required === 'string' 
        ? config.required 
        : `${config.label} es obligatorio`;
    }

    if (config.min) {
      rules.min = {
        value: config.min,
        message: `Fecha mínima: ${formatDateForDisplay(config.min, config.type)}`,
      };
    }

    if (config.max) {
      rules.max = {
        value: config.max,
        message: `Fecha máxima: ${formatDateForDisplay(config.max, config.type)}`,
      };
    }

    // Callback onChange personalizado
    if (config.onChange) {
      rules.onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        config.onChange!(e.target.value);
      };
    }

    return rules;
  }, [config]);

  // Determinar el span de columnas
  const colSpanClass = useMemo(() => {
    const spans = {
      1: '',
      2: 'md:col-span-2',
      3: 'md:col-span-3',
      4: 'md:col-span-4',
    };
    return spans[config.colSpan || 1];
  }, [config.colSpan]);

  // Formatear fecha para mostrar en mensajes
  const formatDateForDisplay = (dateStr: string, type: string): string => {
    if (!dateStr) return '';
    
    try {
      if (type === 'time') {
        return dateStr; // Time ya está en formato HH:mm
      }
      
      if (type === 'datetime-local') {
        const date = new Date(dateStr);
        return date.toLocaleString('es-ES', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
      
      // type === 'date'
      const date = new Date(dateStr + 'T00:00:00');
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // Obtener el texto del placeholder según el tipo
  const getPlaceholder = (): string => {
    if (config.placeholder) return config.placeholder;
    
    switch (config.type) {
      case 'date':
        return 'dd/mm/aaaa';
      case 'datetime-local':
        return 'dd/mm/aaaa hh:mm';
      case 'time':
        return 'hh:mm';
      default:
        return '';
    }
  };

  // Obtener el ícono apropiado
  const getIcon = () => {
    return <CalendarIcon className="w-5 h-5" />;
  };

  return (
    <div className={`space-y-2 ${colSpanClass} ${config.className || ''}`}>
      {/* Label */}
      <label className="block text-sm font-semibold text-gray-800 dark:text-gray-100">
        {config.label} {config.required && <span className="text-red-500 font-bold">*</span>}
      </label>

      {/* Input Container */}
      <div className="relative">
        {/* Ícono de calendario */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none">
          {getIcon()}
        </div>

        <input
          {...register(config.name, validationRules)}
          type={config.type}
          min={config.min}
          max={config.max}
          placeholder={getPlaceholder()}
          className={`${fieldClasses} pl-11`}
          disabled={isSubmitting || config.disabled}
          style={{ 
            colorScheme: 'light',
          }}
        />

        {/* Success Icon */}
        <AnimatePresence>
          {fieldStatus === 'success' && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              <CheckCircleIcon className="w-5 h-5 text-green-500 dark:text-green-400" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Error Message */}
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm text-red-600 dark:text-red-400 font-medium flex items-center gap-1"
        >
          <span className="inline-block w-1 h-1 bg-red-500 rounded-full"></span>
          {error.message}
        </motion.p>
      )}

      {/* Help Text */}
      {config.helpText && !error && (
        <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
          {config.helpText}
        </p>
      )}
    </div>
  );
};