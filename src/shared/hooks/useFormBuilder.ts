// src/hooks/useFormBuilder.ts
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, UseFormReturn } from 'react-hook-form';
import { FormApiHandlers, FormBuilderConfig } from '../types/formBuilder';

interface UseFormBuilderOptions<T> {
  config: FormBuilderConfig<T>;
  apiHandlers?: FormApiHandlers<T>;
  redirectPath?: string;
  onDataLoaded?: (data: T) => void;
  onSuccess?: (data: T, isEditMode: boolean) => void;
  onError?: (error: any, isEditMode: boolean) => void;
}

interface UseFormBuilderReturn<T> {
  formMethods: UseFormReturn<any>;
  isLoading: boolean;
  isSubmitting: boolean;
  isEditMode: boolean;
  handleSubmit: (data: T) => Promise<void>;
  handleCancel: () => void;
  loadData: (entityId: number) => Promise<void>;
}

/**
 * Hook personalizado para manejar la lógica de FormBuilder
 * Útil cuando necesitas más control desde el componente page
 */
export function useFormBuilder<T = any>({
  config,
  apiHandlers,
  redirectPath,
  onDataLoaded,
  onSuccess,
  onError,
}: UseFormBuilderOptions<T>): UseFormBuilderReturn<T> {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = !!id;

  // Inicializar react-hook-form
  const formMethods = useForm<any>({
    mode: 'onBlur',
    defaultValues: config.defaultValues || {},
  });

  const { setValue, reset } = formMethods;

  // Extraer mensaje de error
  const extractErrorMessage = useCallback((error: any): string => {
    if (error.response?.data) {
      const data = error.response.data;
      return data.message || data.error || data.details || 'Error al procesar la solicitud';
    }
    return error.message || 'Error desconocido';
  }, []);

  // Cargar datos por ID
  const loadData = useCallback(async (entityId: number) => {
    if (!apiHandlers?.fetchById) return;

    setIsLoading(true);
    try {
      const result = await apiHandlers.fetchById(entityId);
      const data = result[0];

      // Auto-poblar campos
      Object.keys(data).forEach((key) => {
        setValue(key, data[key], {
          shouldTouch: true,
          shouldValidate: true,
        });
      });

      if (onDataLoaded) {
        onDataLoaded(data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      if (onError) {
        onError(error, isEditMode);
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [apiHandlers, setValue, onDataLoaded, onError, isEditMode]);

  // Cargar datos en modo edición
  useEffect(() => {
    if (isEditMode && id) {
      loadData(parseInt(id, 10));
    }
  }, [isEditMode, id, loadData]);

  // Handler de submit
  const handleSubmit = useCallback(async (data: T) => {
    setIsSubmitting(true);

    try {
      if (isEditMode && id && apiHandlers?.update) {
        await apiHandlers.update(parseInt(id, 10), data);
      } else if (!isEditMode && apiHandlers?.create) {
        await apiHandlers.create(data);
      }

      if (onSuccess) {
        onSuccess(data, isEditMode);
      }

      if (redirectPath) {
        navigate(redirectPath);
      }
    } catch (error) {
      console.error('Submit error:', error);
      if (onError) {
        onError(error, isEditMode);
      }
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, [isEditMode, id, apiHandlers, onSuccess, onError, redirectPath, navigate]);

  // Handler de cancelación
  const handleCancel = useCallback(() => {
    if (isSubmitting) return;

    if (redirectPath) {
      navigate(redirectPath);
    } else {
      reset();
    }
  }, [isSubmitting, redirectPath, navigate, reset]);

  return {
    formMethods,
    isLoading,
    isSubmitting,
    isEditMode,
    handleSubmit,
    handleCancel,
    loadData,
  };
}

/**
 * Hook simplificado para validación de campos
 * Útil para obtener clases CSS según el estado del campo
 */
export function useFieldValidation(formMethods: UseFormReturn<any>) {
  const { formState: { errors, touchedFields }, watch } = formMethods;
  const formValues = watch();

  const getFieldStatus = useCallback(
    (fieldName: string): 'error' | 'success' | 'default' => {
      const hasError = errors[fieldName];
      const isTouched = touchedFields[fieldName];
      const hasValue = formValues[fieldName];

      if (hasError) return 'error';
      if (isTouched && hasValue) return 'success';
      return 'default';
    },
    [errors, touchedFields, formValues]
  );

  const getFieldClasses = useCallback(
    (fieldName: string, baseClasses: string = '') => {
      const status = getFieldStatus(fieldName);
      const statusClasses = {
        error: 'border-red-300 dark:border-red-800 focus:border-red-500',
        success: 'border-green-300 dark:border-green-800 focus:border-green-500',
        default: 'border-gray-200 dark:border-gray-800 focus:border-gray-400',
      };

      return `${baseClasses} ${statusClasses[status]}`;
    },
    [getFieldStatus]
  );

  return {
    getFieldStatus,
    getFieldClasses,
  };
}

/**
 * Hook para manejar arrays de opciones dinámicas
 * Útil para selects que cargan datos desde API
 */
export function useDynamicOptions<T = any>(
  fetchFunction?: () => Promise<T[]>,
  transform?: (items: T[]) => Array<{ value: string | number; label: string }>
) {
  const [options, setOptions] = useState<Array<{ value: string | number; label: string }>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOptions = useCallback(async () => {
    if (!fetchFunction) return;

    setIsLoading(true);
    setError(null);

    try {
      const data = await fetchFunction();
      const transformedOptions = transform ? transform(data) : data as any;
      setOptions(transformedOptions);
    } catch (err) {
      console.error('Error loading options:', err);
      setError(err instanceof Error ? err.message : 'Error loading options');
    } finally {
      setIsLoading(false);
    }
  }, [fetchFunction, transform]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  return {
    options,
    isLoading,
    error,
    reload: loadOptions,
  };
}