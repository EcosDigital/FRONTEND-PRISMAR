import { useEffect, useState, useCallback, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FormBuilderProps } from '../../types/formBuilder';
import { FormRenderer } from './FormRenderer';
import { FormTabs } from './FormTabs';
import LoadingOverlay from '../common/loader';
import { useToast } from '../common/toast';
import Button from '../ui/Button';

/**
 * Convierte strings numéricos ("5" → 5) recursivamente, preservando
 * instancias de File/Blob (campos de imagen) sin tocarlas — un
 * JSON.stringify/parse las destruye porque no tienen propiedades
 * enumerables propias.
 */
function convertNumericStrings(value: any): any {
  if (value instanceof File || value instanceof Blob) return value;

  if (Array.isArray(value)) return value.map(convertNumericStrings);

  if (value && typeof value === 'object') {
    const result: Record<string, any> = {};
    for (const key in value) {
      result[key] = convertNumericStrings(value[key]);
    }
    return result;
  }

  if (typeof value === 'string' && value.trim() !== '' && !isNaN(Number(value))) {
    return Number(value);
  }

  return value;
}

/**
 * FormBuilder: Componente maestro para crear formularios dinámicos
 * ✨ ACTUALIZADO: Ahora soporta tabs para formularios extensos
 */
export function FormBuilder<T = any>({
  config,
  handlers,
  redirectPath,
  successMessages = {
    create: 'Registro creado exitosamente',
    update: 'Registro actualizado exitosamente',
  },
  onSuccess,
  onError,
  submitButtonText,
  cancelButtonText = 'Cancelar',
  editSubmitText = 'Actualizando...',
  createSubmitText = 'Registrando...',
  showCancelButton = true,
  formClassName,
}: FormBuilderProps<T>) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // ✨ NUEVO: Estado para tabs
  const [activeTab, setActiveTab] = useState<string>(
    config.tabs?.[0]?.id || ''
  );

  // Refs para evitar múltiples cargas
  const hasLoadedData = useRef(false);
  const isLoadingData = useRef(false);

  const isEditMode = !!id;

  // ✨ Determinar si usamos modo tabs o tradicional
  const useTabs = !!config.tabs && config.tabs.length > 0;
  const tabsConfig = config.tabsConfig || {};

  // Inicializar react-hook-form
  const formMethods = useForm<any>({
    mode: 'onBlur',
    defaultValues: config.defaultValues || {},
  });

  const { handleSubmit, setValue, reset } = formMethods;

  // Extraer mensaje de error
  const extractErrorMessage = useCallback((error: any): string => {
    console.error("Error details:", error);
    
    if (error?.response?.data?.error) {
      return error.response.data.error;
    }
    if (error?.response?.data?.message) {
      return error.response.data.message;
    }
    if (error?.message) {
      return error.message;
    }
    
    return 'Ocurrió un error inesperado';
  }, []);

  // Cargar datos en modo edición
  useEffect(() => {
    const loadData = async () => {
      if (!isEditMode) return;
      if (!id) return;
      if (!handlers.onLoadData) return;
      if (hasLoadedData.current) return;
      if (isLoadingData.current) return;

      hasLoadedData.current = true;
      isLoadingData.current = true;
      setIsLoading(true);

      try {
        const data = await handlers.onLoadData(id);

        Object.keys(data).forEach((key) => {
          setValue(key, (data as any)[key], {
            shouldTouch: false,
            shouldValidate: false,
            shouldDirty: false
          });
        });
        formMethods.clearErrors();
      } catch (error) {
        console.error(`❌ Error cargando datos para ID ${id}:`, error);
        
        const errorMsg = extractErrorMessage(error);
        showToast('error', 'Error al cargar datos', errorMsg);
        
        if (onError) {
          onError(error, isEditMode);
        }

        hasLoadedData.current = false;
      } finally {
        isLoadingData.current = false;
        setIsLoading(false);
      }
    };

    loadData();
  }, [isEditMode, id]);

  // ✨ Handler para cambio de tab con validación opcional
  const handleTabChange = useCallback(async (tabId: string) => {
    // Si se requiere validación antes de cambiar
    if (tabsConfig.validateOnTabChange && tabsConfig.allowTabSwitch !== false) {
      const isValid = await formMethods.trigger();
      if (!isValid) {
        showToast('warning', 'Campos incompletos', 'Por favor completa los campos requeridos');
        return;
      }
    }
    
    setActiveTab(tabId);
  }, [tabsConfig, formMethods, showToast]);

  // Handler de submit
  const handleFormSubmit = useCallback(async (data: any) => {
    setIsSubmitting(true);

    try {
      // ✨ El submit recolecta TODOS los datos del formulario
      // independientemente de la tab activa
      await handlers.onSubmit(convertNumericStrings(data), isEditMode);

      if (redirectPath) {
        const message = isEditMode ? successMessages.update : successMessages.create;
        sessionStorage.setItem('formSuccess', message || 'Operación exitosa');
      }

      if (onSuccess) {
        onSuccess(data, isEditMode);
      }

      if (redirectPath) {
        navigate(redirectPath);
      }
    } catch (error) {
      console.error(`❌ Error al enviar formulario:`, error);
      
      const errorMsg = extractErrorMessage(error);
      showToast('error', 'Error al guardar', errorMsg);
      
      if (onError) {
        onError(error, isEditMode);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [
    isEditMode,
    handlers,
    onSuccess,
    onError,
    redirectPath,
    navigate,
    successMessages,
    extractErrorMessage,
    showToast,
  ]);

  // Handler de cancelación
  const handleCancel = useCallback(() => {
    if (isSubmitting) return;
    
    if (redirectPath) {
      navigate(redirectPath);
    } else {
      reset();
    }
  }, [isSubmitting, redirectPath, navigate, reset]);

  // Determinar títulos
  const title = isEditMode 
    ? (config.editTitle || config.title || '')
    : (config.title || 'Nuevo Registro');
  
  const subtitle = isEditMode
    ? (config.editSubtitle || config.subtitle)
    : config.subtitle;

  // Función para generar las clases del grid
  const getGridClass = (cols: number) => {
    const gridClasses = {
      1: 'grid-cols-1',
      2: 'md:grid-cols-2',
      3: 'md:grid-cols-3',
      4: 'md:grid-cols-4',
      5: 'md:grid-cols-5',
    };
    return gridClasses[cols as keyof typeof gridClasses] || 'md:grid-cols-2';
  };

  // ✨ Renderizar filas de campos
  const renderFormRows = (rows: any[]) => {
    return rows.map((row, rowIndex) => (
      <div
        key={rowIndex}
        className={`grid ${getGridClass(row.cols)} gap-5 ${row.className || ''}`}
      >
        {row.columns.map((fieldConfig: any, colIndex: number) => (
          <FormRenderer
            key={fieldConfig.name || `field-${rowIndex}-${colIndex}`}
            config={{
              ...fieldConfig,
              disabled: fieldConfig.disabled || (isEditMode && fieldConfig.disabledOnEdit)
            }}
            formMethods={formMethods}
            isSubmitting={isSubmitting}
            isEditMode={isEditMode}
            rowIndex={rowIndex}
          />
        ))}
      </div>
    ));
  };

  // Texto del botón de submit
  const submitText = submitButtonText || (isEditMode ? 'Actualizar' : 'Registrar');
  const loadingText = isEditMode ? editSubmitText : createSubmitText;

  if (isLoading) {
    return (
      <LoadingOverlay
        isVisible={true}
        title={isEditMode ? 'Cargando datos' : 'Cargando formulario'}
        description="Por favor espera un momento..."
        logoSize={120}
      />
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className={`w-full max-w-7xl mx-auto px-4 ${formClassName || ''}`}
      >
        <form onSubmit={handleSubmit(handleFormSubmit)}>
          <div className="bg-white dark:bg-gray-800/90 backdrop-blur-sm dark:border-gray-700">
            <div className="p-6 space-y-6">
              
              {/* Header */}
              {(title || subtitle) && (
                <div className="border-b-2 border-gray-200 dark:border-gray-700 pb-4">
                  {title && (
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                      {title}
                    </h1>
                  )}
                  {subtitle && (
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 font-medium">
                      {subtitle}
                    </p>
                  )}
                </div>
              )}

              {/* ✨ NUEVO: Renderizado condicional según modo tabs o tradicional */}
              {useTabs ? (
                // Modo con Tabs
                <FormTabs
                  tabs={config.tabs!}
                  activeTab={activeTab}
                  onTabChange={handleTabChange}
                  variant={tabsConfig.variant}
                  position={tabsConfig.position}
                  showTabNumbers={tabsConfig.showTabNumbers}
                  formMethods={formMethods}
                >
                  {(activeTabData) => (
                    <div className="space-y-5">
                      {activeTabData.customContent
                        ? activeTabData.customContent
                        : renderFormRows(activeTabData.rows)}
                    </div>
                  )}
                </FormTabs>
              ) : (
                // Modo tradicional (sin tabs)
                <div className="space-y-5">
                  {renderFormRows(config.rows || [])}
                </div>
              )}

              {/* Form Actions */}
              <div className="flex justify-end gap-3 pt-5 border-t-2 border-gray-200 dark:border-gray-700">
                {showCancelButton && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isSubmitting}
                    className="px-6 py-2.5 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 text-sm rounded-lg font-semibold hover:bg-gray-100 dark:hover:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm"
                  >
                    {cancelButtonText}
                  </button>
                )}

                <Button
                  type="submit"
                  text={isSubmitting ? loadingText : submitText}
                  variant="primary"
                  size="sm"
                  fullWidth={false}
                  disabled={isSubmitting}
                  loading={isSubmitting}
                  icon="save"
                  iconPosition="right"
                />
              </div>

            </div>
          </div>
        </form>
      </motion.div>

      <LoadingOverlay
        isVisible={isSubmitting}
        title={isEditMode ? 'Actualizando registro' : 'Creando registro'}
        description="Por favor espera un momento..."
        logoSize={120}
      />
    </>
  );
}