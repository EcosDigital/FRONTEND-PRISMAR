import React, { useMemo } from 'react';
import { CheckCircleIcon as CheckCircleSolidIcon } from '@heroicons/react/24/solid';
import { SwitchFieldConfig, FieldRendererProps } from '../../../types/formBuilder';
import { Controller } from 'react-hook-form';

interface SwitchRendererProps extends FieldRendererProps {
  config: SwitchFieldConfig;
}

export const SwitchRenderer: React.FC<SwitchRendererProps> = ({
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

  // Labels por defecto
  const activeLabel = config.activeLabel || 'Activo';
  const inactiveLabel = config.inactiveLabel || 'Inactivo';
  const activeDescription = config.activeDescription || 'Habilitado';
  const inactiveDescription = config.inactiveDescription || 'Deshabilitado';

  return (
    <div className={`space-y-1 ${colSpanClass} ${config.className || ''}`}>
      {/* Label - Tamaño reducido */}
      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
        {config.label} {config.required && <span className="text-red-500">*</span>}
      </label>

      {/* Switch Controller - ALTURA REDUCIDA de 40 a 24 */}
      <Controller
        name={config.name}
        control={control}
        rules={{
          required: config.required 
            ? typeof config.required === 'string' 
              ? config.required 
              : `${config.label} es obligatorio`
            : false
        }}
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
                ? 'border-green-500 bg-green-50 dark:bg-green-950/20 hover:bg-green-100 dark:hover:bg-green-950/30'
                : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 hover:border-gray-400 dark:hover:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            {field.value ? (
              <>
                <CheckCircleSolidIcon className="w-8 h-8 text-green-500 mb-1" />
                <span className="text-xs font-medium text-green-700 dark:text-green-400">
                  {activeLabel}
                </span>
                <span className="text-[10px] text-green-600 dark:text-green-500 mt-0.5">
                  {activeDescription}
                </span>
              </>
            ) : (
              <>
                <div className="w-8 h-8 rounded-full border-2 border-gray-300 dark:border-gray-600 mb-1" />
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {inactiveLabel}
                </span>
                <span className="text-[10px] text-gray-500 dark:text-gray-500 mt-0.5">
                  {inactiveDescription}
                </span>
              </>
            )}
          </button>
        )}
      />

      {/* Error Message */}
      {error && (
        <p className="text-xs text-red-600 dark:text-red-400">
          {error.message}
        </p>
      )}

      {/* Help Text */}
      {config.helpText && !error && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {config.helpText}
        </p>
      )}
    </div>
  );
};