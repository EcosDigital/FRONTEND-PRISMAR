import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircleIcon, ChevronDownIcon, XMarkIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { SelectFieldConfig, FieldRendererProps, SelectOption } from '../../../types/formBuilder';

interface SelectRendererProps extends FieldRendererProps {
  config: SelectFieldConfig;
}

export const SelectFieldRenderer: React.FC<SelectRendererProps> = ({
  config,
  register,
  error,
  isSubmitting,
  formMethods,
  rowIndex = 0,
}) => {
  const { watch, setValue } = formMethods;
  const fieldValue = watch(config.name);
  
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [options, setOptions] = useState<SelectOption[]>(config.options || []);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (config.options && config.options.length > 0) {
      setOptions(config.options);
    }
  }, [config.options]);

  useEffect(() => {
    if (config.onLoad && options.length === 0 && !isLoadingOptions) {
      setIsLoadingOptions(true);
      config.onLoad()
        .then((loadedOptions) => {
          setOptions(loadedOptions);
        })
        .catch((err) => {
          console.error('Error loading options:', err);
          setOptions([]);
        })
        .finally(() => {
          setIsLoadingOptions(false);
        });
    }
  }, [config.onLoad]);

  

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    if (!config.isSearchable || !searchTerm) return options;
    
    return options.filter(opt => 
      opt.label.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [options, searchTerm, config.isSearchable]);

  const fieldStatus = useMemo(() => {
    if (error) return 'error';
    if (fieldValue && !error) return 'success';
    return 'default';
  }, [error, fieldValue]);

  const selectedLabel = useMemo(() => {
    if (!fieldValue) return config.placeholder || 'Seleccionar...';
    
    if (config.isMulti) {
      const values = Array.isArray(fieldValue) ? fieldValue : [fieldValue];
      const labels = values.map(val => 
        options.find(opt => opt.value === val)?.label
      ).filter(Boolean);
      return labels.length > 0 ? labels.join(', ') : config.placeholder || 'Seleccionar...';
    }
    
    return options.find(opt => opt.value === fieldValue)?.label || config.placeholder || 'Seleccionar...';
  }, [fieldValue, options, config.isMulti, config.placeholder]);

  const handleSelect = async (optionValue: string | number) => {
    let newValue: any;
    
    if (config.isMulti) {
      const currentValues = Array.isArray(fieldValue) ? fieldValue : [];
      newValue = currentValues.includes(optionValue)
        ? currentValues.filter(v => v !== optionValue)
        : [...currentValues, optionValue];
    } else {
      newValue = optionValue;
      setIsOpen(false);
      setSearchTerm('');
    }
    
    setValue(config.name, newValue, { shouldValidate: true });
    
    // ✅ Llamar onChange (legacy)
    if (config.onChange) {
      config.onChange(newValue);
    }
    
    // ✅ Llamar onSelect con formMethods (nuevo - permite re-validación)
    if (config.onSelect) {
      await config.onSelect(newValue, formMethods);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newValue = config.isMulti ? [] : '';
    setValue(config.name, newValue, { shouldValidate: true });
    if (config.onChange) config.onChange(newValue);
    if (config.onSelect) config.onSelect(newValue, formMethods);
  };

  const isSelected = (optionValue: string | number) => {
    if (config.isMulti) {
      const values = Array.isArray(fieldValue) ? fieldValue : [];
      return values.includes(optionValue);
    }
    return fieldValue === optionValue;
  };

  const fieldClasses = useMemo(() => {
    const base = 'w-full px-4 py-3 rounded-lg transition-all duration-200 outline-none cursor-pointer flex items-center justify-between text-sm font-medium min-h-[46px]';
    
    const statusClasses = {
      error: 'bg-white dark:bg-gray-900 border-2 border-red-400 dark:border-red-500 text-gray-900 dark:text-white hover:border-red-500 dark:hover:border-red-400 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30',
      success: 'bg-white dark:bg-gray-900 border-2 border-green-400 dark:border-green-500 text-gray-900 dark:text-white hover:border-green-500 dark:hover:border-green-400 focus:ring-2 focus:ring-green-200 dark:focus:ring-green-900/30',
      default: 'bg-white dark:bg-gray-900 border-2 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:border-gray-400 dark:hover:border-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/30',
    };

    return `${base} ${statusClasses[fieldStatus]} ${isSubmitting || config.disabled ? 'opacity-50 cursor-not-allowed' : ''}`;
  }, [fieldStatus, isSubmitting, config.disabled]);

  const validationRules = useMemo(() => {
    const rules: any = {};
    if (config.required) {
      rules.required = typeof config.required === 'string' 
        ? config.required 
        : `${config.label} es obligatorio`;
    }
    return rules;
  }, [config]);

  return (
    <div className={`space-y-1 ${config.className || ''}`} ref={dropdownRef}>
      <input type="hidden" {...register(config.name, validationRules)} />
      
      <label className="block text-sm font-semibold text-gray-800 dark:text-gray-100">
        {config.label} {config.required && <span className="text-red-500 font-bold">*</span>}
      </label>

      <div className="relative">
        <button
          type="button"
          onClick={() => !isSubmitting && !config.disabled && setIsOpen(!isOpen)}
          className={fieldClasses}
          disabled={isSubmitting || config.disabled}
        >
          <span className={fieldValue ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}>
            {selectedLabel}
          </span>
          
          <div className="flex items-center gap-2">
            {config.isClearable && fieldValue && !isSubmitting && !config.disabled && (
              <XMarkIcon 
                className="w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" 
                onClick={handleClear}
              />
            )}
            
            {fieldStatus === 'success' && (
              <CheckCircleIcon className="w-5 h-5 text-green-500 dark:text-green-400" />
            )}
            
            <ChevronDownIcon 
              className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} 
            />
          </div>
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="absolute z-50 w-full mt-2 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-64 overflow-hidden"
            >
              {config.isSearchable && (
                <div className="p-2 border-b-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                  <div className="relative">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Buscar..."
                      className="w-full pl-9 pr-3 py-2 bg-white dark:bg-gray-900 border-2 border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400"
                      autoFocus
                    />
                  </div>
                </div>
              )}

              <div className="overflow-y-auto max-h-52">
                {isLoadingOptions ? (
                  <div className="p-4 text-center text-sm text-gray-500">
                    Cargando opciones...
                  </div>
                ) : filteredOptions.length === 0 ? (
                  <div className="p-4 text-center text-sm text-gray-500">
                    No hay opciones disponibles
                  </div>
                ) : (
                  filteredOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => !option.disabled && handleSelect(option.value)}
                      disabled={option.disabled}
                      className={`w-full px-4 py-3 text-left text-sm font-medium transition-colors ${
                        isSelected(option.value)
                          ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-l-4 border-blue-500'
                          : 'text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 border-l-4 border-transparent'
                      } ${option.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{option.label}</span>
                        {isSelected(option.value) && (
                          <CheckCircleIcon className="w-4 h-4" />
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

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

      {config.helpText && !error && (
        <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
          {config.helpText}
        </p>
      )}
    </div>
  );
};