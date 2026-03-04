import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircleIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { CharInputFieldConfig, FieldRendererProps } from '../../../types/formBuilder';
import { Controller } from 'react-hook-form';

interface CharInputRendererProps extends FieldRendererProps {
  config: CharInputFieldConfig;
}

export const CharInputRenderer: React.FC<CharInputRendererProps> = ({
  config,
  error,
  isSubmitting,
  formMethods,
}) => {
  const { control, setValue } = formMethods;
  
  const length = config.length || 6;
  const charType = config.charType || 'numeric';
  const secure = config.secure || false;
  const separator = config.separator || '';
  const separatorPositions = config.separatorPositions || [];

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [values, setValues] = useState<string[]>(Array(length).fill(''));
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  // ✅ Si el campo está deshabilitado, no mostrar error
  const shouldShowError = error && !config.disabled;

  const isValidChar = useCallback((char: string): boolean => {
    if (!char) return false;
    
    switch (charType) {
      case 'numeric':
        return /^\d$/.test(char);
      case 'alpha':
        return /^[a-zA-Z]$/.test(char);
      case 'alphanumeric':
        return /^[a-zA-Z0-9]$/.test(char);
      default:
        return true;
    }
  }, [charType]);

  const getCompleteValue = useCallback((vals: string[]) => {
    return vals.join('');
  }, []);

  const handleChange = useCallback((index: number, value: string, onChange: (val: string) => void) => {
    const char = value.slice(-1);
    
    if (!char) {
      const newValues = [...values];
      newValues[index] = '';
      setValues(newValues);
      
      const completeValue = getCompleteValue(newValues);
      onChange(completeValue);
      
      if (config.onChange) {
        config.onChange(completeValue);
      }
      return;
    }

    if (!isValidChar(char)) {
      return;
    }

    const newValues = [...values];
    newValues[index] = char.toUpperCase();
    setValues(newValues);

    const completeValue = getCompleteValue(newValues);
    // ✅ Actualizar con shouldValidate: true para disparar validación
    onChange(completeValue);
    
    // ✅ Forzar re-validación inmediata si el campo ya fue tocado
    setTimeout(() => {
      formMethods.trigger(config.name);
    }, 0);

    if (config.onChange) {
      config.onChange(completeValue);
    }

    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    } else {
      if (newValues.every(v => v !== '')) {
        if (config.onComplete) {
          config.onComplete(completeValue);
        }
        // ✅ Validar al completar
        setTimeout(() => {
          formMethods.trigger(config.name);
        }, 0);
      }
    }
  }, [values, length, isValidChar, getCompleteValue, config, formMethods]);

  const handleKeyDown = useCallback((index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (values[index] === '' && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    }
    
    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }
    
    if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  }, [values, length]);

  const handlePaste = useCallback((e: React.ClipboardEvent, onChange: (val: string) => void) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, length);
    
    const newValues = Array(length).fill('');
    
    for (let i = 0; i < pastedData.length && i < length; i++) {
      const char = pastedData[i];
      if (isValidChar(char)) {
        newValues[i] = char.toUpperCase();
      }
    }
    
    setValues(newValues);
    
    const completeValue = getCompleteValue(newValues);
    onChange(completeValue);
    
    if (config.onChange) {
      config.onChange(completeValue);
    }

    const lastFilledIndex = newValues.findIndex(v => v === '');
    const focusIndex = lastFilledIndex === -1 ? length - 1 : lastFilledIndex;
    inputRefs.current[focusIndex]?.focus();

    if (newValues.every(v => v !== '') && config.onComplete) {
      config.onComplete(completeValue);
    }
  }, [length, isValidChar, getCompleteValue, config]);

  const handleClear = useCallback((onChange: (val: string) => void) => {
    const newValues = Array(length).fill('');
    setValues(newValues);
    onChange('');
    
    if (config.onChange) {
      config.onChange('');
    }
    
    inputRefs.current[0]?.focus();
  }, [length, config]);

  useEffect(() => {
    if (config.autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [config.autoFocus]);

  const colSpanClass = useMemo(() => {
    const spans = {
      1: '',
      2: 'md:col-span-2',
      3: 'md:col-span-3',
      4: 'md:col-span-4',
    };
    return spans[config.colSpan || 1];
  }, [config.colSpan]);

  // ✅ Validación que respeta el estado disabled
  const validationRules = useMemo(() => {
    if (config.disabled) {
      return {};
    }

    const rules: any = {};
    if (config.required) {
      rules.required = typeof config.required === 'string' 
        ? config.required 
        : `${config.label} es obligatorio`;
      
      rules.validate = (value: string) => {
        if (value.length !== length) {
          return 'Por favor completa todos los campos';
        }
        return true;
      };
    }
    return rules;
  }, [config, length]);

  const isComplete = values.every(v => v !== '');
  const hasValue = values.some(v => v !== '');

  return (
    <div className={`space-y-2 ${colSpanClass} ${config.className || ''}`}>
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-gray-800 dark:text-gray-100">
          {config.label} {config.required && !config.disabled && <span className="text-red-500 font-bold">*</span>}
        </label>

        {hasValue && !isSubmitting && !config.disabled && (
          <Controller
            name={config.name}
            control={control}
            rules={validationRules}
            render={({ field }) => (
              <button
                type="button"
                onClick={() => handleClear(field.onChange)}
                className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 flex items-center gap-1 transition-colors"
              >
                <XMarkIcon className="w-3 h-3" />
                Limpiar
              </button>
            )}
          />
        )}
      </div>

      <Controller
        name={config.name}
        control={control}
        rules={validationRules}
        render={({ field }) => (
          <div className="flex items-center gap-2">
            {Array.from({ length }).map((_, index) => (
              <React.Fragment key={index}>
                <motion.input
                  ref={(el) => (inputRefs.current[index] = el)}
                  type={secure ? 'password' : 'text'}
                  inputMode={charType === 'numeric' ? 'numeric' : 'text'}
                  maxLength={1}
                  value={values[index]}
                  onChange={(e) => handleChange(index, e.target.value, field.onChange)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={(e) => handlePaste(e, field.onChange)}
                  onFocus={() => setFocusedIndex(index)}
                  onBlur={() => setFocusedIndex(-1)}
                  disabled={isSubmitting || config.disabled}
                  className={`w-14 px-4 py-3 text-center text-sm font-medium rounded-lg transition-all duration-200 outline-none ${
                    shouldShowError
                      ? 'bg-white dark:bg-gray-900 border-2 border-red-400 dark:border-red-500 text-gray-900 dark:text-white'
                      : values[index]
                      ? 'bg-white dark:bg-gray-900 border-2 border-green-400 dark:border-green-500 text-gray-900 dark:text-white'
                      : 'bg-white dark:bg-gray-900 border-2 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:border-gray-400 dark:hover:border-gray-500'
                  } ${
                    focusedIndex === index
                      ? 'ring-2 ring-blue-200 dark:ring-blue-900/30 border-blue-500 dark:border-blue-400'
                      : ''
                  } ${
                    isSubmitting || config.disabled ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  style={{ minHeight: '46px' }}
                  whileTap={{ scale: 0.98 }}
                />

                {separator && separatorPositions.includes(index) && index < length - 1 && (
                  <span className="text-lg font-bold text-gray-400 dark:text-gray-600 flex-shrink-0">
                    {separator}
                  </span>
                )}
              </React.Fragment>
            ))}

            {isComplete && !shouldShowError && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                className="flex-shrink-0"
              >
                <CheckCircleIcon className="w-5 h-5 text-green-500 dark:text-green-400" />
              </motion.div>
            )}
          </div>
        )}
      />

      {/* ✅ Solo mostrar error si NO está disabled */}
      {shouldShowError && (
        <motion.p
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm text-red-600 dark:text-red-400 font-medium flex items-center justify-center gap-1"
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