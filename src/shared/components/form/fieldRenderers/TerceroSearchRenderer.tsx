import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  UserCircleIcon,
  XMarkIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleSolid } from '@heroicons/react/24/solid';
import { Controller } from 'react-hook-form';
import DataTable, { TableColumn, TableAction } from '../../common/dataTable';
import { FieldRendererProps } from '../../../types/formBuilder';

// ─── Tipos ───────────────────────────────────────────────────────────────────

export interface Tercero {
  id: number | string;
  numero_documento: string;
  nombre: string;
  [key: string]: any; // campos extra que puedan venir del backend
}

export interface TerceroSearchFieldConfig {
  type: 'search_tercero';
  name: string;
  label: string;
  required?: boolean | string;
  disabled?: boolean;
  placeholder?: string;
  helpText?: string;
  className?: string;
  colSpan?: 1 | 2 | 3 | 4;

  /**
   * Función que recibe el término de búsqueda y devuelve una promesa
   * con el array de terceros encontrados.
   * Si no se proporciona, el componente mostrará un aviso.
   */
  onSearch?: (term: string) => Promise<Tercero[]>;

  /**
   * Columnas extra a mostrar en la tabla de resultados (además de
   * "Documento" y "Nombre" que siempre se incluyen).
   */
  extraColumns?: TableColumn[];

  /** Callback opcional cuando se selecciona un tercero */
  onSelect?: (tercero: Tercero) => void;
}

interface TerceroSearchRendererProps extends FieldRendererProps {
  config: TerceroSearchFieldConfig;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const MIN_SEARCH_LENGTH = 2;

// ─── Componente ──────────────────────────────────────────────────────────────

export const TerceroSearchRenderer: React.FC<TerceroSearchRendererProps> = ({
  config,
  error,
  isSubmitting,
  formMethods,
}) => {
  const { control, setValue, watch } = formMethods;

  // Valor almacenado en el formulario: { id, numero_documento, nombre } | null
  const fieldValue: Tercero | null = watch(config.name) ?? null;

  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<Tercero[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // ── Limpiar resultados si ya hay un tercero seleccionado
 useEffect(() => {
  if (fieldValue?.id) {
    setResults([]);
    setHasSearched(false);
    setSearchTerm('');
    // Limpiar el error porque el tercero ya está seleccionado
    formMethods.clearErrors(config.name);
  }
}, [fieldValue?.id]);

  // ── Columnas base de la tabla
  const baseColumns: TableColumn[] = useMemo(
    () => [
      {
        key: 'numero_documento',
        label: 'Documento',
        priority: 'high',
      },
      {
        key: 'nombre',
        label: 'Nombre',
        priority: 'high',
      },
      ...(config.extraColumns ?? []),
    ],
    [config.extraColumns]
  );

  // ── Validaciones
  const validationRules = useMemo(() => {
    if (config.disabled) return {};

    const rules: any = {};
    if (config.required) {
      rules.required =
        typeof config.required === 'string'
          ? config.required
          : `${config.label} es obligatorio`;

      rules.validate = (value: Tercero | null) => {
        if (!value || !value.id) {
          return typeof config.required === 'string'
            ? config.required
            : 'Debes seleccionar un tercero';
        }
        return true;
      };
    }
    return rules;
  }, [config]);

  // ── Normaliza cualquier respuesta del backend a un array seguro
  const normalizeResults = (raw: any): Tercero[] => {
    if (!raw) return [];

    // Ya es un array
    if (Array.isArray(raw)) return raw;

    // Es un objeto con una propiedad que contiene el array
    const arrayKeys = ['data', 'results', 'items', 'records', 'terceros', 'list'];
    for (const key of arrayKeys) {
      if (Array.isArray(raw[key])) return raw[key];
    }

    // Es un único objeto (no array), lo envuelve
    if (typeof raw === 'object' && raw.id !== undefined) return [raw];

    // Cualquier otro caso: array vacío, sin crash
    return [];
  };

  // ── Handler de búsqueda
  const handleSearch = useCallback(async () => {
    const term = searchTerm.trim();
    if (term.length < MIN_SEARCH_LENGTH) return;

    if (!config.onSearch) {
      setSearchError('No se configuró la función de búsqueda (onSearch).');
      setHasSearched(true);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    setHasSearched(false);

    try {
      const raw = await config.onSearch(term);
      const normalized = normalizeResults(raw);
      setResults(normalized);
      setHasSearched(true);

      if (normalized.length === 0) {
        setSearchError('No se encontraron resultados para la búsqueda.');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ??
        err?.response?.data?.error ??
        err?.message ??
        'Error al realizar la búsqueda. Intenta nuevamente.';
      setSearchError(msg);
      setResults([]);
      setHasSearched(true);
    } finally {
      setIsSearching(false);
    }
  }, [searchTerm, config]);

  // ── Búsqueda con Enter
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearch();
      }
    },
    [handleSearch]
  );

  // ── Seleccionar un tercero
  const handleSelect = useCallback(
    (row: Tercero, onChange: (val: Tercero) => void) => {
      const selected: Tercero = {
        id: row.id,
        numero_documento: row.numero_documento,
        nombre: row.nombre,
        ...row,
      };
      onChange(selected);
      setValue(config.name, selected, { shouldValidate: true });
      setResults([]);
      setHasSearched(false);
      setSearchTerm('');

      if (config.onSelect) config.onSelect(selected);
    },
    [config, setValue]
  );

  // ── Limpiar selección
  const handleClear = useCallback(
    (onChange: (val: null) => void) => {
      onChange(null);
      setValue(config.name, null, { shouldValidate: false });
      setResults([]);
      setHasSearched(false);
      setSearchTerm('');
      setTimeout(() => inputRef.current?.focus(), 50);
    },
    [config.name, setValue]
  );

  // ── Acciones de la tabla
  const tableActions: TableAction[] = useMemo(
    () => [
      {
        label: 'Seleccionar',
        variant: 'primary',
        icon: CheckCircleSolid as any,
        onClick: () => {}, // se sobreescribe abajo vía Controller
      },
    ],
    []
  );

  // ── Clases de col-span
  const colSpanClass = useMemo(() => {
    const map: Record<number, string> = {
      1: '',
      2: 'md:col-span-2',
      3: 'md:col-span-3',
      4: 'md:col-span-4',
    };
    return map[config.colSpan ?? 1] ?? '';
  }, [config.colSpan]);

  const shouldShowError = error && !config.disabled;
  const isDisabled = isSubmitting || !!config.disabled;

  return (
    <div className={`space-y-3 ${colSpanClass} ${config.className ?? ''}`}>
      {/* ── Label ── */}
      <label className="block text-sm font-semibold text-gray-800 dark:text-gray-100">
        {config.label}{' '}
        {config.required && !config.disabled && (
          <span className="text-red-500 font-bold">*</span>
        )}
      </label>

      <Controller
        name={config.name}
        control={control}
        rules={validationRules}
        render={({ field }) => (
          <div className="space-y-3">
            {/* ── Tercero seleccionado ── */}
            <AnimatePresence>
              {field.value && (
                <motion.div
                  key="selected-tercero"
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border-2 border-blue-200 dark:border-blue-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                      <CheckCircleSolid className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide leading-none mb-0.5">
                        Tercero seleccionado
                      </p>
                      <p className="text-sm font-bold text-blue-900 dark:text-blue-100 truncate">
                        {field.value.nombre}
                      </p>
                      <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                        Doc: {field.value.numero_documento}
                      </p>
                    </div>
                  </div>

                  {!isDisabled && (
                    <button
                      type="button"
                      onClick={() => handleClear(field.onChange)}
                      className="flex-shrink-0 p-1.5 rounded-md text-blue-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      title="Cambiar tercero"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Campo de búsqueda (oculto si ya hay selección) ── */}
            {!field.value && (
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none">
                    <UserCircleIcon className="w-5 h-5" />
                  </div>

                  <input
                    ref={inputRef}
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      config.placeholder ?? 'Documento o nombre del tercero...'
                    }
                    disabled={isDisabled}
                    className={`w-full pl-11 pr-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 outline-none
                      ${
                        shouldShowError
                          ? 'bg-white dark:bg-gray-900 border-2 border-red-400 dark:border-red-500 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30'
                          : 'bg-white dark:bg-gray-900 border-2 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:border-gray-400 dark:hover:border-gray-500 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/30'
                      }
                      ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}
                      placeholder:text-gray-400 dark:placeholder:text-gray-500 placeholder:font-normal`}
                  />
                </div>

                {/* Botón buscar */}
                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={isDisabled || searchTerm.trim().length < MIN_SEARCH_LENGTH || isSearching}
                  className={`flex-shrink-0 flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold transition-all duration-200
                    ${
                      isDisabled || searchTerm.trim().length < MIN_SEARCH_LENGTH || isSearching
                        ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed border-2 border-gray-200 dark:border-gray-700'
                        : 'bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white border-2 border-transparent shadow-sm hover:shadow-md'
                    }`}
                >
                  {isSearching ? (
                    <svg
                      className="w-4 h-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                  ) : (
                    <MagnifyingGlassIcon className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">
                    {isSearching ? 'Buscando...' : 'Buscar'}
                  </span>
                </button>
              </div>
            )}

            {/* ── Resultados de búsqueda ── */}
            <AnimatePresence>
              {!field.value && (hasSearched || isSearching || searchError) && (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="border-2 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
                >
                  {/* Header de resultados */}
                  <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                      {isSearching
                        ? 'Buscando...'
                        : searchError
                        ? 'Error en la búsqueda'
                        : `${results.length} resultado${results.length !== 1 ? 's' : ''} encontrado${results.length !== 1 ? 's' : ''}`}
                    </p>
                    {hasSearched && !isSearching && (
                      <button
                        type="button"
                        onClick={() => {
                          setResults([]);
                          setHasSearched(false);
                        }}
                        className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors flex items-center gap-1"
                      >
                        <XMarkIcon className="w-3.5 h-3.5" />
                        Cerrar
                      </button>
                    )}
                  </div>

                  {/* Error de búsqueda */}
                  {searchError && (
                    <div className="flex items-center gap-2 px-4 py-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400">
                      <ExclamationCircleIcon className="w-4 h-4 flex-shrink-0" />
                      <p className="text-sm">{searchError}</p>
                    </div>
                  )}

                  {/* Tabla de resultados */}
                  {!searchError && (
                    <div className="bg-white dark:bg-gray-900 max-h-72 overflow-y-auto">
                      <DataTable
                        columns={baseColumns}
                        data={results}
                        isLoading={isSearching}
                        emptyMessage="No se encontraron terceros con ese criterio"
                        showPagination={results.length > 5}
                        itemsPerPage={5}
                        pageSizeOptions={[5, 10]}
                        actions={[
                          {
                            label: 'Seleccionar',
                            variant: 'primary',
                            icon: CheckCircleSolid as any,
                            onClick: (row: Tercero) =>
                              handleSelect(row, field.onChange),
                          },
                        ]}
                      />
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      />

      {/* ── Mensaje de error de validación ── */}
      <AnimatePresence>
        {shouldShowError && (
          <motion.p
            key="field-error"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-sm text-red-600 dark:text-red-400 font-medium flex items-center gap-1"
          >
            <span className="inline-block w-1.5 h-1.5 bg-red-500 rounded-full flex-shrink-0" />
            {error.message}
          </motion.p>
        )}
      </AnimatePresence>

      {/* ── Texto de ayuda ── */}
      {config.helpText && !shouldShowError && (
        <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
          {config.helpText}
        </p>
      )}
    </div>
  );
};

export default TerceroSearchRenderer;