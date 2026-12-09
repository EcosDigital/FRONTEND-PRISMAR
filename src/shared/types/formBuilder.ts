// src/types/formBuilder.ts
import { FieldError, UseFormReturn } from 'react-hook-form';

/**
 * Tipos base para opciones de select
 */
export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

/**
 * Configuración base compartida por todos los campos
 */
export interface BaseFieldConfig {
  type: string;
  name: string;
  label: string;
  required?: DynamicProp<boolean | string>;
  disabled?: DynamicProp<boolean>;
  className?: string;
  colSpan?: 1 | 2 | 3 | 4;
  helpText?: string;
  onChange?: (value: any) => void;
  disabledOnEdit?: boolean;
}

export type DynamicProp<T> = T | ((formValues: any) => T);

/**
 * Configuración para campo de texto
 */
export interface TextFieldConfig extends BaseFieldConfig {
  type: 'text' | 'email' | 'password' | 'number';
  placeholder?: string;
  maxLength?: number;
  minLength?: number;
  pattern?: RegExp;
  patternMessage?: string;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (value: string | number) => void;
}

/**
 * Configuración para textarea
 */
export interface TextareaFieldConfig extends BaseFieldConfig {
  type: 'textarea';
  rows?: number;
  maxLength?: number;
  minLength?: number;
  onChange?: (value: string) => void;
}

/**
 * Configuración para select/dropdown
 */
export interface SelectFieldConfig extends BaseFieldConfig {
  type: 'select';
  options: SelectOption[];
  isMulti?: boolean;
  isSearchable?: boolean;
  isClearable?: boolean;
  onChange?: (value: string | number | string[] | number[]) => void;
  onLoad?: () => Promise<SelectOption[]>;
  onSelect?: (value: any, formMethods: UseFormReturn<any>) => void | Promise<void>;
}

/**
 * Configuración para switch/toggle
 */
export interface SwitchFieldConfig extends BaseFieldConfig {
  type: 'switch';
  activeLabel?: string;
  inactiveLabel?: string;
  activeDescription?: string;
  inactiveDescription?: string;
  onChange?: (value: boolean) => void;
}

/**
 * Configuración para carga de imágenes
 */
export interface ImageUploadFieldConfig extends BaseFieldConfig {
  type: 'image';
  uploadEndpoint?: string;
  maxSize?: number;
  acceptedFormats?: string[];
  onUpload?: (url: string) => void;
  onRemove?: () => void;
  showPreview?: boolean;
}

/**
 * Configuración para checkbox
 */
export interface CheckboxFieldConfig extends BaseFieldConfig {
  type: 'checkbox';
  checkboxLabel?: string;
  onChange?: (checked: boolean) => void;
}

/**
 * Configuración para radio buttons
 */
export interface RadioFieldConfig extends BaseFieldConfig {
  type: 'radio';
  options: SelectOption[];
  inline?: boolean;
  onChange?: (value: string | number) => void;
}

/**
 * Configuración para date picker
 */
export interface DateFieldConfig extends BaseFieldConfig {
  type: 'date' | 'datetime-local' | 'time';
  min?: string;
  max?: string;
  onChange?: (value: string) => void;
}

export interface CheckboxListOption {
  value: number | string;
  label: string;
  description?: string;
  disabled?: boolean;
  category?: string; // Para agrupar por categorías
  badge?: string | number; // Badge opcional (ej: contador)
}

/**
 * ✨ NUEVO: Configuración para char input (código de verificación)
 */
export interface CharInputFieldConfig extends BaseFieldConfig {
  type: 'char';
  length?: number; // Cantidad de caracteres (default: 6)
  charType?: 'numeric' | 'alphanumeric' | 'alpha'; // Tipo de caracteres permitidos
  autoFocus?: boolean; // Auto-focus al primer input
  secure?: boolean; // Ocultar caracteres (modo password)
  separator?: string; // Separador visual entre inputs (ej: '-')
  separatorPositions?: number[]; // Posiciones donde mostrar separador
  onChange?: (value: string) => void; // Callback con el código completo
  onComplete?: (value: string) => void; // Callback cuando se completa el código
}

export interface CheckboxListFieldConfig extends BaseFieldConfig {
  type: 'checkbox-list';
  options: CheckboxListOption[];
  showSearch?: boolean; // Mostrar barra de búsqueda
  showSelectAll?: boolean; // Mostrar botón "Seleccionar Todo"
  allowGridView?: boolean; // Permitir vista en grid
  defaultViewMode?: 'list' | 'grid'; // Vista por defecto
  groupByCategory?: boolean; // Agrupar opciones por categoría
  minSelections?: number; // Mínimo de selecciones requeridas
  maxSelections?: number; // Máximo de selecciones permitidas
  onChange?: (selectedIds: (number | string)[]) => void;
  onLoad?: () => Promise<CheckboxListOption[]>; // Cargar opciones dinámicamente
}


export interface TerceroSearchFieldConfig extends BaseFieldConfig {
  type: 'search_tercero';
  placeholder?: string;
  extraColumns?: any[];
  onSearch?: (term: string) => Promise<any[]>;
  onSelect?: (tercero: any) => void;
}

export interface SelectableListOption {
  value: number | string;
  label: string;
  description?: string;
  badge?: string;
  disabled?: boolean;
}

export interface SelectableListFieldConfig extends BaseFieldConfig {
  type: 'selectable-list';
  options?: SelectableListOption[];
  onLoad?: () => Promise<SelectableListOption[]>;
  onChange?: (value: (number | string)[]) => void;
  onSelectItem?: (item: SelectableListOption, formMethods: any) => void;
  showSearch?: boolean;
  searchPlaceholder?: string;
  listBgClass?: string;
  maxSelections?: number;
  minSelections?: number;
  selectButtonLabel?: string;
}

/**
 * Unión de todos los tipos de campos
 */
export type FieldConfig =
  | TextFieldConfig
  | TextareaFieldConfig
  | SelectFieldConfig
  | SwitchFieldConfig
  | ImageUploadFieldConfig
  | CheckboxFieldConfig
  | RadioFieldConfig
  | DateFieldConfig
  | CharInputFieldConfig
  | CheckboxListFieldConfig
  | TerceroSearchFieldConfig
  | SelectableListFieldConfig;

/**
 * Configuración de una fila en el formulario
 */
export interface FormRow {
  columns: FieldConfig[];
  cols: 1 | 2 | 3 | 4 | 5;
  className?: string;
}

/**
 * ✨ NUEVO: Configuración de una pestaña (Tab)
 */
export interface FormTab {
  id: string;
  label: string;
  icon?: string; // Nombre del icono de Heroicons (opcional)
  description?: string; // Descripción breve de la pestaña
  rows: FormRow[];
  disabled?: boolean; // Deshabilitar pestaña
  badge?: string | number; // Badge para mostrar contador o estado
  /**
   * Contenido propio de la pestaña, para casos que no encajan en el modelo
   * de campos de formulario (ej. un panel con guardado independiente por
   * fila, no ligado al submit general). Si se define, reemplaza el
   * renderizado de `rows` para esta pestaña.
   */
  customContent?: import('react').ReactNode;
}

/**
 * Handlers personalizados del formulario
 */
export interface FormHandlers<T = any> {
  onSubmit: (data: T, isEditMode: boolean) => Promise<void> | void;
  onLoadData?: (id: string | number) => Promise<T>;
}

/**
 * Mensajes de éxito personalizables
 */
export interface FormSuccessMessages {
  create?: string;
  update?: string;
}

/**
 * ✨ ACTUALIZADO: Configuración completa del formulario con soporte para tabs
 */
export interface FormBuilderConfig<T = any> {
  // Modo tradicional (sin tabs)
  rows?: FormRow[];
  
  // ✨ Modo tabs (nuevo)
  tabs?: FormTab[];
  
  defaultValues?: Partial<T>;
  title?: string;
  subtitle?: string;
  editTitle?: string;
  editSubtitle?: string;
  
  // ✨ Configuración de tabs
  tabsConfig?: {
    variant?: 'default' | 'pills' | 'underline'; // Estilo de las tabs
    position?: 'top' | 'left'; // Posición de las tabs
    showTabNumbers?: boolean; // Mostrar numeración (1, 2, 3...)
    allowTabSwitch?: boolean; // Permitir cambio libre de tabs (default: true)
    validateOnTabChange?: boolean; // Validar antes de cambiar de tab
  };
}

/**
 * Props del componente FormBuilder
 */
export interface FormBuilderProps<T = any> {
  config: FormBuilderConfig<T>;
  handlers: FormHandlers<T>;
  redirectPath?: string;
  successMessages?: FormSuccessMessages;
  onSuccess?: (data: any, isEditMode: boolean) => void;
  onError?: (error: any, isEditMode: boolean) => void;
  submitButtonText?: string;
  cancelButtonText?: string;
  editSubmitText?: string;
  createSubmitText?: string;
  showCancelButton?: boolean;
  formClassName?: string;
}

/**
 * Props para los renderers de campos individuales
 */
export interface FieldRendererProps {
  config: FieldConfig;
  register: any;
  error?: FieldError;
  value?: any;
  onChange?: (value: any) => void;
  isSubmitting: boolean;
  formMethods: UseFormReturn<any>;
  isEditMode?: boolean;
  rowIndex?: number;
}

/**
 * Props específicas para TextFieldRenderer
 */
export interface TextFieldRendererProps extends FieldRendererProps {
  config: TextFieldConfig;
}

/**
 * Estado del FormBuilder
 */
export interface FormBuilderState {
  isLoading: boolean;
  isSubmitting: boolean;
  isEditMode: boolean;
  error: string | null;
}

/**
 * Validación personalizada
 */
export interface FieldValidation {
  required?: boolean | string;
  minLength?: { value: number; message: string };
  maxLength?: { value: number; message: string };
  min?: { value: number; message: string };
  max?: { value: number; message: string };
  pattern?: { value: RegExp; message: string };
  validate?: (value: any) => boolean | string;
}

/**
 * Opciones de renderizado
 */
export interface RenderOptions {
  showLabels?: boolean;
  showHelpText?: boolean;
  showValidationIcons?: boolean;
  compact?: boolean;
}

/**
 * Tipo helper para extraer el tipo de dato del formulario
 */
export type FormData<T> = T extends FormBuilderConfig<infer U> ? U : never;