import React, { useState, useCallback, useMemo } from 'react';
import { XMarkIcon, CloudArrowUpIcon, PhotoIcon } from '@heroicons/react/24/outline';
import { ImageUploadFieldConfig, FieldRendererProps } from '../../../types/formBuilder';
import { Controller } from 'react-hook-form';

interface ImageUploadRendererProps extends FieldRendererProps {
  config: ImageUploadFieldConfig;
}

export const ImageUploadRenderer: React.FC<ImageUploadRendererProps> = ({
  config,
  error,
  isSubmitting,
  formMethods,
}) => {
  const { control, watch } = formMethods;
  const fieldValue = watch(config.name);
  
  const [preview, setPreview] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const maxSize = config.maxSize || 2;
  const acceptedFormats = config.acceptedFormats || ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
  const showPreview = config.showPreview !== false;

  const validateFile = useCallback((file: File): string | null => {
    if (!file.type.startsWith('image/')) {
      return 'Por favor selecciona una imagen válida';
    }

    if (!acceptedFormats.includes(file.type)) {
      const formats = acceptedFormats.map(f => f.split('/')[1].toUpperCase()).join(', ');
      return `Formato no permitido. Solo: ${formats}`;
    }

    if (file.size > maxSize * 1024 * 1024) {
      return `La imagen no debe superar ${maxSize}MB`;
    }

    return null;
  }, [maxSize, acceptedFormats]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleUpload = useCallback(async (file: File, onChange: (value: File) => void) => {
    setUploadError(null);

    const validationError = validateFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    try {
      const base64Preview = await fileToBase64(file);
      setPreview(base64Preview);
      
      // Guardar el File directamente en el formulario
      onChange(file as any); // Forzar el tipo
      formMethods.setValue(config.name, file, { shouldValidate: true }); // Setear directamente

      if (config.onUpload) {
        config.onUpload(file as any);
      }

      setUploadError(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error al cargar imagen');
      setPreview('');
    }
  }, [validateFile, config]);

  const handleDrop = useCallback((e: React.DragEvent, onChange: (value: File) => void) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (isSubmitting || config.disabled) return;

    const file = e.dataTransfer.files[0];
    if (file) {
      handleUpload(file, onChange);
    }
  }, [isSubmitting, config.disabled, handleUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!isSubmitting && !config.disabled) {
      setIsDragging(true);
    }
  }, [isSubmitting, config.disabled]);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleRemove = useCallback((onChange: (value: any) => void) => {
    setPreview('');
    onChange(null);
    setUploadError(null);
    
    if (config.onRemove) {
      config.onRemove();
    }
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

  const validationRules = useMemo(() => {
    const rules: any = {};
    if (config.required) {
      rules.required = typeof config.required === 'string' 
        ? config.required 
        : `${config.label} es obligatorio`;
    }
    return rules;
  }, [config]);

  const imageToShow = useMemo(() => {
    if (preview) return preview;
    
    if (fieldValue) {
      if (typeof fieldValue === 'string' && fieldValue.trim() !== '') {
        return fieldValue;
      }
    }
    
    return null;
  }, [preview, fieldValue]);

  return (
    <div className={`space-y-1 ${colSpanClass} ${config.className || ''}`}>
      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
        {config.label} {config.required && <span className="text-red-500">*</span>}
      </label>

      <Controller
        name={config.name}
        control={control}
        rules={validationRules}
        render={({ field }) => (
          <div
            onDrop={(e) => handleDrop(e, field.onChange)}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className="relative"
          >
            {showPreview && imageToShow ? (
              <div className="relative group">
                <div className="w-full h-32 rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-800 flex items-center justify-center">
                  <img
                    src={imageToShow}
                    alt="Preview"
                    className="w-full h-full object-contain"
                  />
                </div>

                {!isSubmitting && !config.disabled && (
                  <button
                    type="button"
                    onClick={() => handleRemove(field.onChange)}
                    className="absolute top-1.5 right-1.5 p-1 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <XMarkIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <label
                className={`w-full h-32 border-2 border-dashed rounded-lg flex flex-col items-center justify-center transition-colors ${
                  isSubmitting || config.disabled
                    ? 'opacity-50 cursor-not-allowed'
                    : 'cursor-pointer'
                } ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20'
                    : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600'
                }`}
              >
                {isDragging ? (
                  <>
                    <CloudArrowUpIcon className="w-8 h-8 mb-1.5 text-blue-500" />
                    <span className="text-xs text-blue-600 dark:text-blue-400">
                      Suelta aquí
                    </span>
                  </>
                ) : (
                  <>
                    <PhotoIcon className="w-8 h-8 mb-1.5 text-gray-400" />
                    <span className="text-xs text-gray-600 dark:text-gray-400">
                      {config.placeholder || 'Subir imagen'}
                    </span>
                    <span className="text-[10px] text-gray-400 mt-0.5">
                      {acceptedFormats.map(f => f.split('/')[1].toUpperCase()).join(', ')} (max. {maxSize}MB)
                    </span>
                  </>
                )}

                <input
                  type="file"
                  accept={acceptedFormats.join(',')}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUpload(file, field.onChange);
                  }}
                  className="hidden"
                  disabled={isSubmitting || config.disabled}
                />
              </label>
            )}
          </div>
        )}
      />

      {(error || uploadError) && (
        <p className="text-xs text-red-600 dark:text-red-400">
          {error?.message || uploadError}
        </p>
      )}

      {config.helpText && !error && !uploadError && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {config.helpText}
        </p>
      )}
    </div>
  );
};