import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { TextFieldConfig } from '../../../types/formBuilder';
import { FieldRendererProps } from '../../../types/formBuilder';

interface TextFieldRendererProps extends FieldRendererProps {
  config: TextFieldConfig;
}

export const TextFieldRenderer: React.FC<TextFieldRendererProps> = ({
  config,
  register,
  error,
  isSubmitting,
  formMethods,
}) => {
  const { watch } = formMethods;
  const fieldValue = watch(config.name);

  // ✅ Si el campo está deshabilitado, no mostrar error
  const shouldShowError = error && !config.disabled;

  const fieldStatus = useMemo(() => {
    if (shouldShowError) return 'error';
    if (fieldValue && !shouldShowError) return 'success';
    return 'default';
  }, [shouldShowError, fieldValue]);

  const fieldClasses = useMemo(() => {
    const base = 'w-full px-4 py-3 rounded-lg transition-all duration-200 outline-none text-sm font-medium placeholder:text-gray-400 dark:placeholder:text-gray-500 placeholder:font-normal';
    
    const statusClasses = {
      error: 'bg-white dark:bg-gray-900 border-2 border-red-400 dark:border-red-500 text-gray-900 dark:text-white focus:border-red-500 dark:focus:border-red-400 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30',
      success: 'bg-white dark:bg-gray-900 border-2 border-green-400 dark:border-green-500 text-gray-900 dark:text-white focus:border-green-500 dark:focus:border-green-400 focus:ring-2 focus:ring-green-200 dark:focus:ring-green-900/30',
      default: 'bg-white dark:bg-gray-900 border-2 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:border-gray-400 dark:hover:border-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/30',
    };

    return `${base} ${statusClasses[fieldStatus]}`;
  }, [fieldStatus]);

  const validationRules = useMemo(() => {
    // ✅ Si está disabled, no aplicar validaciones
    if (config.disabled) {
      return {};
    }

    const rules: any = {};

    if (config.required) {
      rules.required = typeof config.required === 'string' 
        ? config.required 
        : `${config.label} es obligatorio`;
    }

    if (config.minLength) {
      rules.minLength = {
        value: config.minLength,
        message: `Mínimo ${config.minLength} caracteres`,
      };
    }

    if (config.maxLength) {
      rules.maxLength = {
        value: config.maxLength,
        message: `Máximo ${config.maxLength} caracteres`,
      };
    }

    if (config.pattern) {
      rules.pattern = {
        value: config.pattern,
        message: config.patternMessage || 'Formato inválido',
      };
    }

    if (config.type === 'number') {
      if (config.min !== undefined) {
        rules.min = {
          value: config.min,
          message: `Valor mínimo: ${config.min}`,
        };
      }

      if (config.max !== undefined) {
        rules.max = {
          value: config.max,
          message: `Valor máximo: ${config.max}`,
        };
      }
    }

    if (config.onChange) {
      rules.onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = config.type === 'number' ? parseFloat(e.target.value) : e.target.value;
        config.onChange!(val);
      };
    }

    return rules;
  }, [config]);

  const colSpanClass = useMemo(() => {
    const spans = {
      1: '',
      2: 'md:col-span-2',
      3: 'md:col-span-3',
      4: 'md:col-span-4',
    };
    return spans[config.colSpan || 1];
  }, [config.colSpan]);

  return (
    <div className={`space-y-2 ${colSpanClass} ${config.className || ''}`}>
      <label className="block text-sm font-semibold text-gray-800 dark:text-gray-100">
        {config.label} {config.required && !config.disabled && <span className="text-red-500 font-bold">*</span>}
      </label>

      <div className="relative">
        <input
          {...register(config.name, validationRules)}
          type={config.type}
          placeholder={config.placeholder}
          className={fieldClasses}
          disabled={isSubmitting || config.disabled}
          step={config.type === 'number' ? config.step : undefined}
        />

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

      {/* ✅ Solo mostrar error si NO está disabled */}
      {shouldShowError && (
        <motion.p
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm text-red-600 dark:text-red-400 font-medium flex items-center gap-1"
        >
          <span className="inline-block w-1 h-1 bg-red-500 rounded-full"></span>
          {error.message}
        </motion.p>
      )}

      {config.helpText && !shouldShowError && (
        <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
          {config.helpText}
        </p>
      )}
    </div>
  );
};