// SelectableListRenderer.tsx
// Componente similar a CheckboxListRenderer pero con botón de selección tipo "hand"
// y diseño compacto que no desperdicia espacio horizontal.

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  PlusCircleIcon,
} from '@heroicons/react/24/outline';
import { Controller } from 'react-hook-form';
import { FieldRendererProps } from '../../../types/formBuilder';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface SelectableListOption {
  value: number | string;
  label: string;
  description?: string;
  badge?: string;
  disabled?: boolean;
}

export interface SelectableListFieldConfig {
  type: 'selectable-list';
  name: string;
  label: string;
  options?: SelectableListOption[];
  onLoad?: () => Promise<SelectableListOption[]>;
  onChange?: (value: (number | string)[]) => void;
  /** Callback que se dispara al presionar el botón verde de cada fila */
  onSelectItem?: (item: SelectableListOption, formMethods: any) => void;
  required?: boolean | string;
  disabled?: boolean;
  colSpan?: 1 | 2 | 3 | 4;
  className?: string;
  helpText?: string;
  showSearch?: boolean;
  /** Clase Tailwind para el fondo del contenedor de la lista. Ej: "bg-blue-50" */
  listBgClass?: string;
  maxSelections?: number;
  minSelections?: number;
  /** Placeholder para la búsqueda */
  searchPlaceholder?: string;
  /** Texto del tooltip del botón verde */
  selectButtonLabel?: string;
}

interface SelectableListRendererProps extends FieldRendererProps {
  config: SelectableListFieldConfig;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const SelectableListRenderer: React.FC<SelectableListRendererProps> = ({
  config,
  error,
  isSubmitting,
  formMethods,
}) => {
  const { control, watch } = formMethods;
  const fieldValue = watch(config.name);

  const [searchTerm, setSearchTerm] = useState('');
  const [options, setOptions] = useState<SelectableListOption[]>(config.options || []);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);

  // ── Cargar opciones dinámicamente ────────────────────────────────────────
  useEffect(() => {
    if (config.onLoad && options.length === 0 && !isLoadingOptions) {
      setIsLoadingOptions(true);
      config.onLoad()
        .then(setOptions)
        .catch(() => setOptions([]))
        .finally(() => setIsLoadingOptions(false));
    }
  }, [config.onLoad]);

  // ── Actualizar cuando config.options cambie externamente ─────────────────
  useEffect(() => {
    if (config.options) {
      setOptions(config.options);
    }
  }, [config.options]);

  // ── Filtrar opciones ──────────────────────────────────────────────────────
  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const term = searchTerm.toLowerCase();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(term) ||
        opt.description?.toLowerCase().includes(term),
    );
  }, [options, searchTerm]);

  // ── Helpers de selección ──────────────────────────────────────────────────
  const currentValues = useMemo(
    () => (Array.isArray(fieldValue) ? fieldValue : []),
    [fieldValue],
  );

  const isSelected = useCallback(
    (id: number | string) => currentValues.includes(id),
    [currentValues],
  );

  const handleToggle = useCallback(
    (optionValue: number | string, onChange: (v: any) => void) => {
      const already = currentValues.includes(optionValue);
      let next: (number | string)[];

      if (already) {
        next = currentValues.filter((v) => v !== optionValue);
      } else {
        if (config.maxSelections && currentValues.length >= config.maxSelections) return;
        next = [...currentValues, optionValue];
      }

      onChange(next);
      config.onChange?.(next);
    },
    [currentValues, config],
  );

  const handleClear = useCallback(
    (onChange: (v: any) => void) => {
      onChange([]);
      config.onChange?.([]);
    },
    [config],
  );

  // ── Validación ────────────────────────────────────────────────────────────
  const validationRules = useMemo(() => {
    const rules: any = {};

    if (config.required) {
      rules.required =
        typeof config.required === 'string'
          ? config.required
          : `${config.label} es obligatorio`;

      rules.validate = (value: any) => {
        if (!Array.isArray(value) || value.length === 0)
          return 'Debes seleccionar al menos una opción';
        if (config.minSelections && value.length < config.minSelections)
          return `Selecciona al menos ${config.minSelections} opciones`;
        if (config.maxSelections && value.length > config.maxSelections)
          return `Máximo ${config.maxSelections} opciones`;
        return true;
      };
    } else if (config.minSelections || config.maxSelections) {
      rules.validate = (value: any) => {
        const len = Array.isArray(value) ? value.length : 0;
        if (config.minSelections && len > 0 && len < config.minSelections)
          return `Selecciona al menos ${config.minSelections} opciones`;
        if (config.maxSelections && len > config.maxSelections)
          return `Máximo ${config.maxSelections} opciones`;
        return true;
      };
    }

    return rules;
  }, [config]);

  // ── Clases ────────────────────────────────────────────────────────────────
  const colSpanClass = useMemo(() => {
    const spans: Record<number, string> = {
      1: '',
      2: 'md:col-span-2',
      3: 'md:col-span-3',
      4: 'md:col-span-4',
    };
    return spans[config.colSpan ?? 1];
  }, [config.colSpan]);

  const listBgClass = config.listBgClass ?? 'bg-white dark:bg-gray-800/30';
  const selectedCount = currentValues.length;
  const selectButtonLabel = config.selectButtonLabel ?? 'Seleccionar';

  // ── Render de cada opción ────────────────────────────────────────────────
  const renderOption = (
    option: SelectableListOption,
    onChange: (v: any) => void,
  ) => {
    const selected = isSelected(option.value);

    return (
      <motion.div
        key={String(option.value)}
        layout
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className={`group flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-150 ${
          selected
            ? 'border-blue-400 dark:border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-transparent hover:border-gray-200 dark:hover:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/30'
        } ${option.disabled || config.disabled || isSubmitting ? 'opacity-50' : 'cursor-pointer'}`}
      >
        {/* Checkbox area — click para marcar/desmarcar */}
        <button
          type="button"
          disabled={option.disabled || config.disabled || isSubmitting}
          onClick={() => handleToggle(option.value, onChange)}
          className="flex items-center gap-2 flex-1 min-w-0 text-left"
        >
          {/* Indicador de check */}
          <div
            className={`flex-shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
              selected
                ? 'bg-blue-500 border-blue-500'
                : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 group-hover:border-blue-400'
            }`}
          >
            {selected && (
              <svg
                className="w-2.5 h-2.5 text-white"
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
              </svg>
            )}
          </div>

          {/* Texto */}
          <div className="min-w-0">
            <p
              className={`text-sm font-medium truncate transition-colors ${
                selected
                  ? 'text-blue-700 dark:text-blue-300'
                  : 'text-gray-700 dark:text-gray-300'
              }`}
            >
              {option.label}
            </p>
            {option.description && (
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {option.description}
              </p>
            )}
          </div>

          {/* Badge opcional */}
          {option.badge && (
            <span className="flex-shrink-0 ml-1 px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-xs font-medium text-gray-600 dark:text-gray-400 rounded">
              {option.badge}
            </span>
          )}
        </button>

        {/* ── Botón verde "hand" ── */}
        <button
          type="button"
          title={selectButtonLabel}
          disabled={option.disabled || config.disabled || isSubmitting}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            config.onSelectItem?.(option, formMethods);
          }}
          className={`flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-md border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-green-400 ${
            option.disabled || config.disabled || isSubmitting
              ? 'opacity-50 cursor-not-allowed border-green-300 bg-green-50 dark:bg-green-900/10'
              : 'border-green-500 bg-green-50 hover:bg-green-500 dark:bg-green-900/20 dark:hover:bg-green-600 text-green-600 hover:text-white dark:text-green-400 dark:hover:text-white'
          }`}
        >
          <PlusCircleIcon   className="w-3.5 h-3.5" />
        </button>
      </motion.div>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className={`space-y-2 ${colSpanClass} ${config.className ?? ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <label className="block text-sm font-semibold text-gray-800 dark:text-gray-100">
          {config.label}{' '}
          {config.required && <span className="text-red-500 font-bold">*</span>}
          {selectedCount > 0 && (
            <span className="ml-2 text-xs font-medium text-blue-600 dark:text-blue-400">
              ({selectedCount})
            </span>
          )}
        </label>

        {/* Botón limpiar */}
        {selectedCount > 0 && !isSubmitting && !config.disabled && (
          <Controller
            name={config.name}
            control={control}
            rules={validationRules}
            render={({ field }) => (
              <button
                type="button"
                onClick={() => handleClear(field.onChange)}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
              >
                <XMarkIcon className="w-3 h-3" />
                Limpiar
              </button>
            )}
          />
        )}
      </div>

      {/* Controller principal */}
      <Controller
        name={config.name}
        control={control}
        rules={validationRules}
        defaultValue={[]}
        render={({ field }) => (
          <div className="space-y-2">
            {/* Búsqueda */}
            {config.showSearch && (
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={config.searchPlaceholder ?? 'Buscar...'}
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-blue-400 dark:focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all"
                />
              </div>
            )}

            {/* Lista de opciones — ancho ajustado al contenido */}
            <div
              className={`inline-flex flex-col w-full max-h-72 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700 p-1.5 ${listBgClass}`}
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#9ca3af #f3f4f6' }}
            >
              {isLoadingOptions ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {searchTerm
                      ? 'No se encontraron resultados'
                      : 'No hay opciones disponibles'}
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {filteredOptions.map((opt) =>
                    renderOption(opt, field.onChange),
                  )}
                </AnimatePresence>
              )}
            </div>

            {/* Límites de selección */}
            {(config.minSelections || config.maxSelections) && !error && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {config.minSelections && config.maxSelections
                  ? `Entre ${config.minSelections} y ${config.maxSelections} opciones`
                  : config.minSelections
                  ? `Mínimo ${config.minSelections} opciones`
                  : `Máximo ${config.maxSelections} opciones`}
              </p>
            )}
          </div>
        )}
      />

      {/* Error */}
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1"
        >
          <span className="inline-block w-1 h-1 bg-red-500 rounded-full" />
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