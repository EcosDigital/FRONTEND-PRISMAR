// src/components/form/FormRenderer.tsx
import React, { useMemo } from "react";
import { UseFormReturn } from "react-hook-form";
import { FieldConfig } from "../../types/formBuilder";

import { TextFieldRenderer } from "./fieldRenderers/TextFieldRenderer";
import { TextareaRenderer } from "./fieldRenderers/TextareaRenderer";
import { SelectFieldRenderer } from "./fieldRenderers/SelectFieldRenderer";
import { SwitchRenderer } from "./fieldRenderers/SwitchRenderer";
import { ImageUploadRenderer } from "./fieldRenderers/ImageUploadRenderer";
import { CharInputRenderer } from "./fieldRenderers/CharInputRenderer";
import { DateFieldRenderer } from "./fieldRenderers/DateFieldRender";
import { CheckboxListRenderer } from "./fieldRenderers/CheckboxListRenderer";
import { CheckboxRenderer } from "./fieldRenderers/CheckboxRenderer";
import { TerceroSearchRenderer } from "./fieldRenderers/TerceroSearchRenderer";
import { SelectableListRenderer } from "./fieldRenderers/Selectablelistrenderer";

interface FormRendererProps {
  config: FieldConfig;
  formMethods: UseFormReturn<any>;
  isSubmitting: boolean;
  isEditMode?: boolean;
  rowIndex?: number;
}

/**
 * FormRenderer: Componente dispatcher que selecciona el renderer apropiado
 * y resuelve propiedades dinámicas basadas en los valores del formulario.
 */
export const FormRenderer: React.FC<FormRendererProps> = ({
  config,
  formMethods,
  isSubmitting,
  isEditMode = false,
  rowIndex = 0,
}) => {
  const {
    register,
    formState: { errors },
    watch,
  } = formMethods;

  // Observar TODOS los valores del formulario para reactividad
  const formValues = watch();

  // Obtener el error específico de este campo
  const fieldError = errors[config.name];

  // Obtener el valor actual del campo
  // ⚠️ Debe declararse ANTES de shouldShowError para poder usarlo en la condición
  const value = formValues[config.name];

  // ✅ Solo mostrar error si el campo ha sido tocado o si se intentó enviar
  // Además, si el valor actual es un objeto válido con id (ej: search_tercero precargado),
  // no mostrar el error aunque el campo haya sido marcado como tocado
  const wasTouched = formMethods.formState.touchedFields[config.name];
  const wasSubmitted = formMethods.formState.isSubmitted;
  const isValidObjectValue =
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    (value as any).id;
  const shouldShowError =
    fieldError && (wasTouched || wasSubmitted) && !isValidObjectValue;

  // Pasar el error real al renderer, pero el renderer decide si mostrarlo
  const error = shouldShowError ? fieldError : undefined;

  // ✅ Resolver propiedades dinámicas
  const resolvedConfig = useMemo(() => {
    const resolved = { ...config };

    // Resolver 'required'
    if (typeof config.required === "function") {
      resolved.required = config.required(formValues);
    }

    // Resolver 'disabled'
    if (typeof config.disabled === "function") {
      resolved.disabled = config.disabled(formValues);
    }

    // Aplicar disabled en modo edición si corresponde
    if (isEditMode && config.disabledOnEdit) {
      resolved.disabled = true;
    }

    return resolved;
  }, [config, formValues, isEditMode]);

  // ✅ Re-validar y limpiar errores cuando cambian las propiedades dinámicas
  React.useEffect(() => {
    const hasError = !!errors[config.name];
    const wasTouched = !!formMethods.formState.touchedFields[config.name];
    const wasSubmitted = formMethods.formState.isSubmitted;

    // Solo actuar si el campo ya fue interactuado
    if (!wasTouched && !wasSubmitted) {
      return;
    }

    // Si el campo ya no es required y tiene error, limpiar el error
    if (!resolvedConfig.required && hasError) {
      formMethods.clearErrors(config.name);
      return;
    }

    // Si el campo es required, re-validar
    if (resolvedConfig.required) {
      setTimeout(() => {
        formMethods.trigger(config.name);
      }, 0);
    }
  }, [resolvedConfig.required, resolvedConfig.disabled]);

  // Props comunes para todos los renderers
  const commonProps = {
    config: resolvedConfig as any,
    register,
    error,
    value,
    isSubmitting,
    formMethods,
    rowIndex,
    isEditMode,
  };

  // Selector de renderer según el tipo
  switch (resolvedConfig.type) {
    case "text":
    case "email":
    case "password":
    case "number":
      return <TextFieldRenderer {...commonProps} />;

    case "textarea":
      return <TextareaRenderer {...commonProps} />;

    case "select":
      return <SelectFieldRenderer {...commonProps} />;

    case "switch":
      return <SwitchRenderer {...commonProps} />;

    case "image":
      return <ImageUploadRenderer {...commonProps} />;

    case "char":
      return <CharInputRenderer {...commonProps} />;

    case "date":
    case "datetime-local":
    case "time":
      return <DateFieldRenderer {...commonProps} />;

    case "checkbox-list":
      return <CheckboxListRenderer {...commonProps} />;

    case "checkbox":
      return <CheckboxRenderer {...commonProps} />;

    case "search_tercero":
      return <TerceroSearchRenderer {...commonProps} />;

    case 'selectable-list':
     return <SelectableListRenderer {...commonProps} />;

    default:
      return (
        <div className="space-y-2 p-4 border border-red-300 dark:border-red-800 rounded-lg bg-red-50 dark:bg-red-950/20">
          <p className="text-sm font-medium text-red-600 dark:text-red-400">
            Error: Tipo de campo no soportado
          </p>
          <p className="text-xs text-red-500 dark:text-red-500">
            El tipo "{(resolvedConfig as any).type}" no está implementado.
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Campo:{" "}
            <code className="px-1 py-0.5 bg-gray-100 dark:bg-gray-800 rounded">
              {resolvedConfig.name}
            </code>
          </p>
        </div>
      );
  }
};

export default React.memo(FormRenderer);
