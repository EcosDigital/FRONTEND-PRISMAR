// CheckboxListRenderer.tsx - CORREGIDO
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircleIcon,
  MagnifyingGlassIcon,
  Squares2X2Icon,
  ListBulletIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { CheckboxListFieldConfig, FieldRendererProps, CheckboxListOption } from '../../../types/formBuilder';
import { Controller } from 'react-hook-form';

interface CheckboxListRendererProps extends FieldRendererProps {
  config: CheckboxListFieldConfig;
}

export const CheckboxListRenderer: React.FC<CheckboxListRendererProps> = ({
  config,
  error,
  isSubmitting,
  formMethods,
}) => {
  const { control, watch, setValue } = formMethods;
  const fieldValue = watch(config.name);
  
  // Debug: Ver el valor actual
  /*useEffect(() => {
    console.log('🔴 fieldValue actual:', fieldValue, 'Tipo:', typeof fieldValue, 'Es array:', Array.isArray(fieldValue));
  }, [fieldValue]);
  */
  const [searchTerm, setSearchTerm] = useState('');
  const [options, setOptions] = useState<CheckboxListOption[]>(config.options || []);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>(config.defaultViewMode || 'list');

  // Cargar opciones dinámicamente si existe onLoad
  useEffect(() => {
    if (config.onLoad && options.length === 0 && !isLoadingOptions) {
      setIsLoadingOptions(true);
      config.onLoad()
        .then((loadedOptions) => {
          setOptions(loadedOptions);
        })
        .catch((err) => {
          console.error('Error loading checkbox list options:', err);
          setOptions([]);
        })
        .finally(() => {
          setIsLoadingOptions(false);
        });
    }
  }, [config.onLoad]);

  // Actualizar opciones cuando config.options cambie
  useEffect(() => {
    if (config.options && config.options.length > 0) {
      setOptions(config.options);
    }
  }, [config.options]);

  // Filtrar opciones según búsqueda
  const filteredOptions = useMemo(() => {
    if (!searchTerm) return options;
    
    const term = searchTerm.toLowerCase();
    return options.filter(opt => 
      opt.label.toLowerCase().includes(term) ||
      opt.description?.toLowerCase().includes(term)
    );
  }, [options, searchTerm]);

  // Agrupar opciones por categoría
  const groupedOptions = useMemo(() => {
    if (!config.groupByCategory) return { 'all': filteredOptions };
    
    return filteredOptions.reduce((acc, opt) => {
      const category = opt.category || 'Sin categoría';
      if (!acc[category]) acc[category] = [];
      acc[category].push(opt);
      return acc;
    }, {} as Record<string, CheckboxListOption[]>);
  }, [filteredOptions, config.groupByCategory]);

  // ✅ CORREGIDO: Verificar si una opción está seleccionada - SIMPLIFICADO
  const isSelected = useCallback((optionId: number | string) => {
    const currentValue = fieldValue || [];
    
    if (!Array.isArray(currentValue)) {
      return false;
    }
    
    // Comparación directa sin conversión - debe coincidir exactamente
    const result = currentValue.includes(optionId);
    
    
    return result;
  }, [fieldValue]);

  // ✅ CORREGIDO: Manejar selección individual - SIMPLIFICADO
  const handleToggle = useCallback((optionId: number | string, onChange: (value: any) => void, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Obtener valor actual y asegurar que sea array
    const currentValues = Array.isArray(fieldValue) ? [...fieldValue] : [];
    
    // Buscar índice con comparación estricta
    const index = currentValues.findIndex(id => id === optionId);
    
    let newValues: (number | string)[];
    
    if (index > -1) {
      // Ya existe, remover
      newValues = currentValues.filter((_, i) => i !== index);
    } else {
      // No existe, verificar límite y agregar
      if (config.maxSelections && currentValues.length >= config.maxSelections) {
        return;
      }
      newValues = [...currentValues, optionId];
    }
    
    
    // Actualizar formulario
    onChange(newValues);
    
    // Callback personalizado
    if (config.onChange) {
      config.onChange(newValues);
    }
  }, [fieldValue, config]);

  // Seleccionar/Deseleccionar todos
  const handleSelectAll = useCallback((onChange: (value: any) => void) => {
    const currentValues = Array.isArray(fieldValue) ? fieldValue : [];
    // ✅ USAR option.value en lugar de option.id
    const allIds = filteredOptions.map(opt => opt.value);
    
    // Verificar si todos están seleccionados
    const allSelected = allIds.every(id => currentValues.includes(id));
    
    if (allSelected) {
      onChange([]);
    } else {
      const idsToSelect = config.maxSelections 
        ? allIds.slice(0, config.maxSelections)
        : allIds;
      onChange(idsToSelect);
    }
    
    if (config.onChange) {
      config.onChange(allSelected ? [] : allIds);
    }
  }, [filteredOptions, fieldValue, config]);

  // Limpiar selección
  const handleClear = useCallback((onChange: (value: any) => void) => {
    onChange([]);
    if (config.onChange) {
      config.onChange([]);
    }
  }, [config]);

  // Validación
  const validationRules = useMemo(() => {
    const rules: any = {};
    
    if (config.required) {
      rules.required = typeof config.required === 'string' 
        ? config.required 
        : `${config.label} es obligatorio`;
      
      rules.validate = (value: any) => {
        if (!Array.isArray(value) || value.length === 0) {
          return 'Debes seleccionar al menos una opción';
        }
        
        if (config.minSelections && value.length < config.minSelections) {
          return `Debes seleccionar al menos ${config.minSelections} opciones`;
        }
        
        if (config.maxSelections && value.length > config.maxSelections) {
          return `Puedes seleccionar máximo ${config.maxSelections} opciones`;
        }
        
        return true;
      };
    } else if (config.minSelections || config.maxSelections) {
      rules.validate = (value: any) => {
        const length = Array.isArray(value) ? value.length : 0;
        
        if (config.minSelections && length > 0 && length < config.minSelections) {
          return `Debes seleccionar al menos ${config.minSelections} opciones`;
        }
        
        if (config.maxSelections && length > config.maxSelections) {
          return `Puedes seleccionar máximo ${config.maxSelections} opciones`;
        }
        
        return true;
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
    return spans[config.colSpan || 2];
  }, [config.colSpan]);

  // Renderizar una opción individual
  const renderOption = (option: CheckboxListOption, onChange: (value: any) => void) => {
    // ✅ CRÍTICO: Usar option.value en lugar de option.id
    const optionValue = option.value;
    const selected = isSelected(optionValue);
    const disabled = option.disabled || isSubmitting || config.disabled;

    if (viewMode === 'grid') {
      return (
        <motion.button
          key={optionValue}
          type="button"
          onClick={(e) => !disabled && handleToggle(optionValue, onChange, e)}
          disabled={disabled}
          whileHover={!disabled ? { y: -2 } : {}}
          whileTap={!disabled ? { scale: 0.98 } : {}}
          className={`group relative p-3 rounded-lg border transition-all text-left ${
            selected
              ? 'bg-blue-50/50 dark:bg-blue-500/10 border-blue-400 dark:border-blue-500 shadow-sm'
              : 'bg-white dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 hover:shadow-sm'
          } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <div className="flex items-start gap-2.5">
            <div className={`flex-shrink-0 w-4 h-4 rounded border mt-0.5 flex items-center justify-center transition-all ${
              selected
                ? 'bg-blue-500 dark:bg-blue-500 border-blue-500 dark:border-blue-500'
                : 'bg-transparent border-gray-300 dark:border-gray-600 group-hover:border-gray-400 dark:group-hover:border-gray-500'
            }`}>
              {selected && (
                <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {option.label}
              </p>
              {option.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                  {option.description}
                </p>
              )}
            </div>
          </div>
        </motion.button>
      );
    }

    // List view
    return (
      <motion.button
        key={optionValue}
        type="button"
        onClick={(e) => !disabled && handleToggle(optionValue, onChange, e)}
        disabled={disabled}
        whileHover={!disabled ? { x: 2 } : {}}
        whileTap={!disabled ? { scale: 0.99 } : {}}
        className={`group w-full px-3 py-2.5 rounded-lg transition-all text-left flex items-center gap-3 ${
          selected
            ? 'bg-blue-50/50 dark:bg-blue-500/10'
            : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
        } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <div className={`flex-shrink-0 w-4 h-4 rounded border flex items-center justify-center transition-all ${
          selected
            ? 'bg-blue-500 dark:bg-blue-500 border-blue-500 dark:border-blue-500'
            : 'bg-transparent border-gray-300 dark:border-gray-600 group-hover:border-gray-400 dark:group-hover:border-gray-500'
        }`}>
          {selected && (
            <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
        
        <div className="flex-1 min-w-0 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className={`text-sm font-medium truncate transition-colors ${
              selected 
                ? 'text-gray-900 dark:text-white' 
                : 'text-gray-700 dark:text-gray-300'
            }`}>
              {option.label}
            </p>
            {option.description && (
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                {option.description}
              </p>
            )}
          </div>

          {option.badge && (
            <span className="flex-shrink-0 px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-xs font-medium text-gray-600 dark:text-gray-400 rounded">
              {option.badge}
            </span>
          )}
        </div>
      </motion.button>
    );
  };

  const selectedCount = Array.isArray(fieldValue) ? fieldValue.length : 0;

  return (
    <div className={`space-y-2.5 ${colSpanClass} ${config.className || ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          {config.label} {config.required && <span className="text-red-500">*</span>}
          {selectedCount > 0 && (
            <span className="ml-2 text-xs text-blue-600 dark:text-blue-400">
              ({selectedCount})
            </span>
          )}
        </label>

        {/* View Toggle */}
        {config.allowGridView && (
          <div className="flex rounded-md bg-gray-100 dark:bg-gray-800 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1 rounded transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <ListBulletIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1 rounded transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Squares2X2Icon className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Controller */}
      <Controller
        name={config.name}
        control={control}
        rules={validationRules}
        defaultValue={[]} // ✅ IMPORTANTE: Valor por defecto vacío
        render={({ field }) => (
          <div className="space-y-3">
            {/* Search & Actions Bar */}
            <div className="flex flex-wrap gap-2">
              {/* Search */}
              {config.showSearch && (
                <div className="flex-1 min-w-[200px] relative">
                  <MagnifyingGlassIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar..."
                    className="w-full pl-8 pr-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-blue-400 dark:focus:border-blue-500 focus:ring-1 focus:ring-blue-400 dark:focus:ring-blue-500 transition-all"
                  />
                </div>
              )}

              <div className="flex gap-2">
                {/* Select All */}
                {config.showSelectAll && (
                  <button
                    type="button"
                    onClick={() => handleSelectAll(field.onChange)}
                    disabled={isSubmitting || config.disabled}
                    className="px-3 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-medium rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-40"
                  >
                    {filteredOptions.every(opt => isSelected(opt.id)) ? 'Deseleccionar' : 'Todo'}
                  </button>
                )}

                {/* Clear */}
                {selectedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleClear(field.onChange)}
                    disabled={isSubmitting || config.disabled}
                    className="px-3 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs font-medium rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-40 flex items-center gap-1"
                  >
                    <XMarkIcon className="w-3 h-3" />
                    Limpiar
                  </button>
                )}
              </div>
            </div>

            {/* Options Container */}
            <div className="max-h-80 overflow-y-auto bg-white dark:bg-gray-800/30 rounded-lg p-2"
              style={{ 
                scrollbarWidth: 'thin',
                scrollbarColor: '#9ca3af #f3f4f6'
              }}
            >
              {isLoadingOptions ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {searchTerm ? 'No se encontraron resultados' : 'No hay opciones disponibles'}
                  </p>
                </div>
              ) : config.groupByCategory ? (
                <div className="space-y-4">
                  {Object.entries(groupedOptions).map(([category, opts]) => (
                    <div key={category}>
                      <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 px-1">
                        {category}
                      </h4>
                      <div className={viewMode === 'grid' ? 'grid grid-cols-2 gap-1.5' : 'space-y-1'}>
                        {opts.map(opt => renderOption(opt, field.onChange))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={viewMode === 'grid' ? 'grid grid-cols-2 gap-1.5' : 'space-y-1'}>
                  {filteredOptions.map(opt => renderOption(opt, field.onChange))}
                </div>
              )}
            </div>

            {/* Info Text */}
            {(config.minSelections || config.maxSelections) && !error && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {config.minSelections && config.maxSelections
                  ? `Entre ${config.minSelections} y ${config.maxSelections} opciones`
                  : config.minSelections
                  ? `Mínimo ${config.minSelections} opciones`
                  : `Máximo ${config.maxSelections} opciones`
                }
              </p>
            )}
          </div>
        )}
      />

      {/* Error Message */}
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1"
        >
          <span className="inline-block w-1 h-1 bg-red-500 rounded-full"></span>
          {error.message}
        </motion.p>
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