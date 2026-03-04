// src/components/form/fieldRenderers/TextareaRenderer.tsx
import React, { useMemo } from 'react';
import { TextareaFieldConfig, FieldRendererProps } from '../../../types/formBuilder';

interface TextareaRendererProps extends FieldRendererProps {
  config: TextareaFieldConfig;
}

export const TextareaRenderer: React.FC<TextareaRendererProps> = ({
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

  // Clases CSS según el estado - PADDING Y TAMAÑO REDUCIDOS
  const fieldClasses = useMemo(() => {
    const base = 'w-full px-3 py-2 rounded-lg transition-all duration-200 outline-none resize-none text-md';
    
    const statusClasses = {
      error: 'bg-white dark:bg-gray-900 border border-red-300 dark:border-red-800 text-gray-900 dark:text-white focus:border-red-500 dark:focus:border-red-600',
      success: 'bg-white dark:bg-gray-900 border border-green-300 dark:border-green-800 text-gray-900 dark:text-white focus:border-green-500 dark:focus:border-green-600',
      default: 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-900 dark:text-white focus:border-gray-400 dark:focus:border-gray-600',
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

    // Callback onChange personalizado
    if (config.onChange) {
      rules.onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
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
    return spans[config.colSpan || 2]; // Por defecto ocupa 2 columnas
  }, [config.colSpan]);

  const currentLength = fieldValue?.length || 0;

  return (
    <div className={`space-y-1 ${colSpanClass} ${config.className || ''}`}>
      {/* Label - Tamaño reducido */}
      <label className="block text-md font-medium text-gray-700 dark:text-gray-300">
        {config.label} {config.required && <span className="text-red-500">*</span>}
      </label>

      {/* Textarea - Altura reducida por defecto */}
      <textarea
        {...register(config.name, validationRules)}
        rows={config.rows || 3}
        placeholder={config.placeholder}
        className={fieldClasses}
        disabled={isSubmitting || config.disabled}
      />

      {/* Footer con error y contador */}
      <div className="flex items-center justify-between gap-2">
        {/* Error Message o Help Text */}
        <div className="flex-1 min-w-0">
          {error ? (
            <p className="text-xs text-red-600 dark:text-red-400 truncate">
              {error.message}
            </p>
          ) : (
            config.helpText && (
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {config.helpText}
              </p>
            )
          )}
        </div>

        {/* Character Counter - SOLO PARA TEXTAREAS */}
        {config.maxLength && (
          <span className={`text-xs flex-shrink-0 ${
            currentLength > config.maxLength 
              ? 'text-red-500 font-medium' 
              : 'text-gray-400'
          }`}>
            {currentLength}/{config.maxLength}
          </span>
        )}
      </div>
    </div>
  );
};