import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { CheckboxFieldConfig, FieldRendererProps } from '../../../types/formBuilder';
import { Controller } from 'react-hook-form';

interface CheckboxRendererProps extends FieldRendererProps {
  config: CheckboxFieldConfig;
}

export const CheckboxRenderer: React.FC<CheckboxRendererProps> = ({
  config,
  error,
  isSubmitting,
  formMethods,
}) => {
  const { control, watch } = formMethods;
  const fieldValue = watch(config.name);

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

  // Validación
  const validationRules = useMemo(() => {
    const rules: any = {};
    
    if (config.required) {
      rules.required = typeof config.required === 'string' 
        ? config.required 
        : `${config.label} es obligatorio`;
      
      // Validar que esté marcado (true)
      rules.validate = (value: boolean) => {
        if (!value) {
          return typeof config.required === 'string' 
            ? config.required 
            : 'Debes aceptar este campo';
        }
        return true;
      };
    }
    
    return rules;
  }, [config]);

  // Determinar layout: inline (checkbox a la izquierda) o card (similar a switch)
  const layout = config.layout || 'inline'; // 'inline' | 'card'

  // Renderizado en modo card (similar al switch)
  if (layout === 'card') {
    return (
      <div className={`space-y-1 ${colSpanClass} ${config.className || ''}`}>
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
          {config.label} {config.required && <span className="text-red-500">*</span>}
        </label>

        <Controller
          name={config.name}
          control={control}
          rules={validationRules}
          defaultValue={false}
          render={({ field }) => (
            <button
              type="button"
              onClick={() => {
                if (!isSubmitting && !config.disabled) {
                  const newValue = !field.value;
                  field.onChange(newValue);
                  if (config.onChange) {
                    config.onChange(newValue);
                  }
                }
              }}
              disabled={isSubmitting || config.disabled}
              className={`w-full h-32 rounded-lg border-2 transition-all flex flex-col items-center justify-center ${
                isSubmitting || config.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              } ${
                field.value
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20 hover:bg-blue-100 dark:hover:bg-blue-950/30'
                  : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 hover:border-gray-400 dark:hover:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {field.value ? (
                <>
                  <CheckCircleIcon className="w-8 h-8 text-blue-500 mb-1" />
                  <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                    Marcado
                  </span>
                  {config.description && (
                    <span className="text-[10px] text-blue-600 dark:text-blue-500 mt-0.5 text-center px-2">
                      {config.description}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <div className="w-8 h-8 rounded-full border-2 border-gray-300 dark:border-gray-600 mb-1 flex items-center justify-center">
                    <div className="w-4 h-4 rounded-full bg-gray-200 dark:bg-gray-700" />
                  </div>
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    No marcado
                  </span>
                  {config.description && (
                    <span className="text-[10px] text-gray-500 dark:text-gray-500 mt-0.5 text-center px-2">
                      {config.description}
                    </span>
                  )}
                </>
              )}
            </button>
          )}
        />

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs text-red-600 dark:text-red-400"
          >
            {error.message}
          </motion.p>
        )}

        {config.helpText && !error && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {config.helpText}
          </p>
        )}
      </div>
    );
  }

  // Renderizado en modo inline (checkbox tradicional a la izquierda del label)
  return (
    <div className={`space-y-1 ${colSpanClass} ${config.className || ''}`}>
      <Controller
        name={config.name}
        control={control}
        rules={validationRules}
        defaultValue={false}
        render={({ field }) => (
          <div className="flex items-start gap-3">
            {/* Checkbox */}
            <button
              type="button"
              onClick={() => {
                if (!isSubmitting && !config.disabled) {
                  const newValue = !field.value;
                  field.onChange(newValue);
                  if (config.onChange) {
                    config.onChange(newValue);
                  }
                }
              }}
              disabled={isSubmitting || config.disabled}
              className={`flex-shrink-0 w-5 h-5 mt-0.5 rounded border-2 flex items-center justify-center transition-all ${
                isSubmitting || config.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              } ${
                field.value
                  ? 'bg-blue-500 dark:bg-blue-500 border-blue-500 dark:border-blue-500'
                  : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500'
              } ${
                error 
                  ? 'border-red-400 dark:border-red-500' 
                  : ''
              }`}
            >
              {field.value && (
                <motion.svg
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-3 h-3 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </motion.svg>
              )}
            </button>

            {/* Label y Description */}
            <div className="flex-1 min-w-0">
              <label
                className={`block text-sm font-medium cursor-pointer ${
                  error 
                    ? 'text-red-600 dark:text-red-400' 
                    : 'text-gray-700 dark:text-gray-300'
                }`}
                onClick={() => {
                  if (!isSubmitting && !config.disabled) {
                    const newValue = !field.value;
                    field.onChange(newValue);
                    if (config.onChange) {
                      config.onChange(newValue);
                    }
                  }
                }}
              >
                {config.label} {config.required && <span className="text-red-500">*</span>}
              </label>

              {config.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {config.description}
                </p>
              )}

              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-xs text-red-600 dark:text-red-400 mt-1"
                >
                  {error.message}
                </motion.p>
              )}

              {config.helpText && !error && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {config.helpText}
                </p>
              )}
            </div>
          </div>
        )}
      />
    </div>
  );
};