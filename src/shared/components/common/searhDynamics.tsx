import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

// ============================================
// TIPOS Y INTERFACES
// ============================================

export interface FilterOption {
  id: number;
  name: string;
}

export interface FilterConfig {
  id: string;
  label: string;
  type: 'tipo' | 'dateRange' | 'estado' | 'estadoMultiple';
  enabled: boolean; // true = mostrar en modal, false = ocultar completamente
  selected?: boolean; // true = usuario lo seleccionó para filtrar
  options?: FilterOption[];
  value?: any;
}

export interface SearchConfig {
  operation: number;
  availableFilters: FilterConfig[];
  placeholder?: string;
}

export interface SearchPayload {
  nombre_codigo?: string;
  filters: Record<string, any>;
  operacion: number;
}

interface UnifiedSearchProps {
  config: SearchConfig;
  onSearch: (payload: SearchPayload) => void;
  loading?: boolean;
}

// ============================================
// COMPONENTE PRINCIPAL: UNIFIED SEARCH
// ============================================

const UnifiedSearch: React.FC<UnifiedSearchProps> = ({ config, onSearch, loading = false }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filters, setFilters] = useState<FilterConfig[]>(
    config.availableFilters.map(f => ({ ...f, selected: false }))
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  //lee cambios externos
  useEffect(() => {
    setFilters(prevFilters => {
      return config.availableFilters.map(newFilter => {
        //validacion existencia filtro
        const existingFilter = prevFilters.find(f => f.id === newFilter.id)

        //actualizar list options
        if (existingFilter) {
          return {
            ...newFilter,
            selected: existingFilter.selected,
            value: existingFilter.value
          }
        }
        //usar valores por default
        return { ...newFilter, selected: false }
      })
    })
  }, [config.availableFilters])

  // Solo filtros habilitados Y seleccionados con valor
  const activeFiltersCount = filters.filter(f => f.enabled && f.selected && f.value).length;
  const hasSearchTerm = searchTerm.trim().length > 0;
  const hasActiveFilters = activeFiltersCount > 0;

  // Validar filtros antes de aplicar
  const validateFilters = (): boolean => {
    const newErrors: Record<string, string> = {};

    filters.forEach(filter => {
      if (filter.enabled && filter.selected) {
        // Validar tipo
        if (filter.type === 'tipo' && !filter.value) {
          newErrors[filter.id] = 'Debes seleccionar un tipo';
        }

        // Validar dateRange
        if (filter.type === 'dateRange') {
          if (!filter.value?.start) {
            newErrors[filter.id] = 'La fecha inicial es obligatoria';
          }
        }

        // Validar estado
        if (filter.type === 'estado' && !filter.value) {
          newErrors[filter.id] = 'Debes seleccionar un estado';
        }

        // Validar estadoMultiple
        if (filter.type === 'estadoMultiple' && !filter.value) {
          newErrors[filter.id] = 'Debes seleccionar una opción';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Función para ejecutar la búsqueda
  const handleSearch = () => {
    if (!validateFilters()) {
      return;
    }

    const activeFilters: Record<string, any> = {};
    
    filters.forEach(filter => {
      if (filter.enabled && filter.selected && filter.value) {
        // Convertir estado a booleano
        if (filter.type === 'estado') {
          activeFilters[filter.id] = filter.value === '1' ? true : false;
        } 
        // Para dateRange, extraer start y end
        else if (filter.type === 'dateRange') {
          if (filter.value.start) {
            activeFilters['fecha_inicial'] = filter.value.start;
          }
          if (filter.value.end) {
            activeFilters['fecha_final'] = filter.value.end;
          }
        }
        // Para tipo, convertir a número
        else if (filter.type === 'tipo') {
          activeFilters[filter.id] = parseInt(filter.value, 10);
        }
        // Para estadoMultiple, convertir a número
        else if (filter.type === 'estadoMultiple') {
          activeFilters[filter.id] = parseInt(filter.value, 10);
        }
        // Para otros tipos, usar el valor directamente
        else {
          activeFilters[filter.id] = filter.value;
        }
      }
    });

    const payload: SearchPayload = {
      nombre_codigo: searchTerm.trim() || undefined,
      filters: activeFilters,
      operacion: config.operation
    };

    onSearch(payload);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !loading) {
      handleSearch();
    }
  };

  const clearSearch = () => {
    setSearchTerm('');
    setFilters(filters.map(f => ({ ...f, selected: false, value: undefined })));
    setErrors({});
  };

  const handleApplyFilters = (updatedFilters: FilterConfig[]) => {
    setFilters(updatedFilters);
    setIsModalOpen(false);
  };

  return (
    <>
      <div className="w-full space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          
          {/* Input de búsqueda */}
          <div className="flex-1 relative group">
            <MagnifyingGlassIcon className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors pointer-events-none z-10" />
            
            <input
              type="text"
              placeholder={config.placeholder || 'Buscar...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading}
              className="w-full pl-12 pr-12 py-3.5 text-base border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400 transition-all shadow-sm hover:shadow-md focus:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            />

            <AnimatePresence>
              {(hasSearchTerm || hasActiveFilters) && !loading && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  onClick={clearSearch}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  <XMarkIcon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {/* Botones de acción */}
          <div className="flex gap-3">
            
            {/* Botón FILTROS */}
            <motion.button
              onClick={() => setIsModalOpen(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={loading}
              className={`relative px-6 py-3.5 rounded-xl font-semibold text-base transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                hasActiveFilters
                  ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-2 border-blue-500 shadow-lg'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-2 border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              <FunnelIcon className="w-5 h-5" />
              <span className="hidden sm:inline">Filtros</span>
              
              {hasActiveFilters && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 bg-blue-600 text-white text-xs font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-gray-900"
                >
                  {activeFiltersCount}
                </motion.span>
              )}
            </motion.button>

            {/* Botón BUSCAR */}
            <motion.button
              onClick={handleSearch}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={loading}
              className="px-8 py-3.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-bold text-base shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span className="hidden sm:inline">Buscando...</span>
                </>
              ) : (
                <>
                  <MagnifyingGlassIcon className="w-5 h-5" />
                  <span className="hidden sm:inline">Buscar</span>
                </>
              )}
            </motion.button>
          </div>
        </div>

        {/* INDICADOR DE BÚSQUEDA ACTIVA */}
        <AnimatePresence>
          {(hasSearchTerm || hasActiveFilters) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <MagnifyingGlassIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                
                {hasSearchTerm && (
                  <span className="text-sm text-blue-700 dark:text-blue-300">
                    Búsqueda: <span className="font-bold">"{searchTerm}"</span>
                  </span>
                )}
                
                {hasActiveFilters && (
                  <span className="text-sm text-blue-700 dark:text-blue-300">
                    {hasSearchTerm && '|'} <span className="font-bold">{activeFiltersCount}</span> filtro(s) activo(s)
                  </span>
                )}
                
                <button
                  onClick={clearSearch}
                  className="ml-auto text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 font-medium"
                >
                  Limpiar todo
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* MODAL DE FILTROS */}
      <FiltersModal
        isOpen={isModalOpen}
        filters={filters}
        errors={errors}
        onClose={() => {
          setIsModalOpen(false);
          setErrors({});
        }}
        onApply={handleApplyFilters}
      />
    </>
  );
};

// ============================================
// COMPONENTE MODAL DE FILTROS (MINIMALISTA)
// ============================================

interface FiltersModalProps {
  isOpen: boolean;
  filters: FilterConfig[];
  errors: Record<string, string>;
  onClose: () => void;
  onApply: (filters: FilterConfig[]) => void;
}

const FiltersModal: React.FC<FiltersModalProps> = ({ isOpen, filters, errors, onClose, onApply }) => {
  const [localFilters, setLocalFilters] = useState<FilterConfig[]>(filters);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>(errors);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  useEffect(() => {
    setLocalErrors(errors);
  }, [errors]);

  const handleToggleFilter = (filterId: string) => {
    setLocalFilters(prev =>
      prev.map(f =>
        f.id === filterId
          ? { ...f, selected: !f.selected, value: !f.selected ? f.value : undefined }
          : f
      )
    );
    // Limpiar error al desmarcar
    if (localErrors[filterId]) {
      const newErrors = { ...localErrors };
      delete newErrors[filterId];
      setLocalErrors(newErrors);
    }
  };

  const handleFilterChange = (filterId: string, value: any) => {
    setLocalFilters(prev =>
      prev.map(f => (f.id === filterId ? { ...f, value } : f))
    );
    // Limpiar error al cambiar valor
    if (localErrors[filterId]) {
      const newErrors = { ...localErrors };
      delete newErrors[filterId];
      setLocalErrors(newErrors);
    }
  };

  const validateAndApply = () => {
    const newErrors: Record<string, string> = {};

    localFilters.forEach(filter => {
      if (filter.enabled && filter.selected) {
        if (filter.type === 'tipo' && !filter.value) {
          newErrors[filter.id] = 'Debes seleccionar un tipo';
        }
        if (filter.type === 'dateRange' && !filter.value?.start) {
          newErrors[filter.id] = 'La fecha inicial es obligatoria';
        }
        if (filter.type === 'estado' && !filter.value) {
          newErrors[filter.id] = 'Debes seleccionar un estado';
        }
        if (filter.type === 'estadoMultiple' && !filter.value) {
          newErrors[filter.id] = 'Debes seleccionar una opción';
        }
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setLocalErrors(newErrors);
      return;
    }

    onApply(localFilters);
  };

  const handleClear = () => {
    setLocalFilters(prev => prev.map(f => ({ ...f, selected: false, value: undefined })));
    setLocalErrors({});
  };

  const activeCount = localFilters.filter(f => f.enabled && f.selected && f.value).length;
  const visibleFilters = localFilters.filter(f => f.enabled); // Solo mostrar filtros habilitados

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* Modal - 50% más pequeño */}
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col"
            >
              
              {/* HEADER - Minimalista */}
              <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FunnelIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                      Filtros
                    </h2>
                  </div>
                  
                  <button
                    onClick={onClose}
                    className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    <XMarkIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                  </button>
                </div>
              </div>

              {/* CONTENT - Solo filtros habilitados */}
              <div className="flex-1 overflow-y-auto p-5">
                {visibleFilters.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
                    No hay filtros disponibles
                  </div>
                ) : (
                  <div className="space-y-4">
                    {visibleFilters.map((filter, index) => (
                      <motion.div
                        key={filter.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="space-y-2"
                      >
                        
                        {/* CHECKBOX Y LABEL */}
                        <label className="flex items-start gap-2 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={filter.selected || false}
                            onChange={() => handleToggleFilter(filter.id)}
                            className="w-4 h-4 mt-0.5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 cursor-pointer"
                          />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {filter.label}
                            </span>
                            {filter.selected && filter.value && (
                              <div className="flex items-center gap-1 mt-0.5">
                                <CheckCircleIcon className="w-3.5 h-3.5 text-green-500" />
                                <span className="text-xs text-green-600 dark:text-green-400">
                                  Aplicado
                                </span>
                              </div>
                            )}
                          </div>
                        </label>

                        {/* CAMPOS DEL FILTRO */}
                        <AnimatePresence>
                          {filter.selected && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden ml-6"
                            >
                              <div className="pt-1 space-y-2">
                                
                                {/* TIPO: SELECT */}
                                {filter.type === 'tipo' && (
                                  <div>
                                    <select
                                      value={filter.value || ''}
                                      onChange={(e) => handleFilterChange(filter.id, e.target.value)}
                                      className={`w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all ${
                                        localErrors[filter.id]
                                          ? 'border-red-500 focus:ring-1 focus:ring-red-500'
                                          : 'border-gray-300 dark:border-gray-600 focus:ring-1 focus:ring-blue-500 focus:border-blue-500'
                                      }`}
                                    >
                                      <option value="">Seleccionar...</option>
                                      {filter.options?.map((option) => (
                                        <option key={option.id} value={option.id}>
                                          {option.name}
                                        </option>
                                      ))}
                                    </select>
                                    {localErrors[filter.id] && (
                                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                        {localErrors[filter.id]}
                                      </p>
                                    )}
                                  </div>
                                )}

                                {/* TIPO: DATERANGE */}
                                {filter.type === 'dateRange' && (
                                  <div>
                                    <div className="space-y-2">
                                      <div>
                                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                                          Desde
                                        </label>
                                        <input
                                          type="date"
                                          value={filter.value?.start || ''}
                                          onChange={(e) =>
                                            handleFilterChange(filter.id, {
                                              ...filter.value,
                                              start: e.target.value
                                            })
                                          }
                                          className={`w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all ${
                                            localErrors[filter.id]
                                              ? 'border-red-500 focus:ring-1 focus:ring-red-500'
                                              : 'border-gray-300 dark:border-gray-600 focus:ring-1 focus:ring-blue-500'
                                          }`}
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                                          Hasta
                                        </label>
                                        <input
                                          type="date"
                                          value={filter.value?.end || ''}
                                          onChange={(e) =>
                                            handleFilterChange(filter.id, {
                                              ...filter.value,
                                              end: e.target.value
                                            })
                                          }
                                          className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-1 focus:ring-blue-500 transition-all"
                                        />
                                      </div>
                                    </div>
                                    {localErrors[filter.id] && (
                                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                        {localErrors[filter.id]}
                                      </p>
                                    )}
                                  </div>
                                )}

                                {/* TIPO: ESTADO (Radio buttons) */}
                                {filter.type === 'estado' && (
                                  <div>
                                    <div className="flex gap-3">
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="radio"
                                          name={`estado-${filter.id}`}
                                          value="1"
                                          checked={filter.value === '1'}
                                          onChange={(e) => handleFilterChange(filter.id, e.target.value)}
                                          className="w-4 h-4 text-blue-600 focus:ring-1 focus:ring-blue-500 cursor-pointer"
                                        />
                                        <span className="text-sm text-gray-700 dark:text-gray-300">Activo</span>
                                      </label>
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="radio"
                                          name={`estado-${filter.id}`}
                                          value="0"
                                          checked={filter.value === '0'}
                                          onChange={(e) => handleFilterChange(filter.id, e.target.value)}
                                          className="w-4 h-4 text-blue-600 focus:ring-1 focus:ring-blue-500 cursor-pointer"
                                        />
                                        <span className="text-sm text-gray-700 dark:text-gray-300">Inactivo</span>
                                      </label>
                                    </div>
                                    {localErrors[filter.id] && (
                                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                        {localErrors[filter.id]}
                                      </p>
                                    )}
                                  </div>
                                )}

                                {/* TIPO: ESTADO MULTIPLE (Select) */}
                                {filter.type === 'estadoMultiple' && (
                                  <div>
                                    <select
                                      value={filter.value || ''}
                                      onChange={(e) => handleFilterChange(filter.id, e.target.value)}
                                      className={`w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all ${
                                        localErrors[filter.id]
                                          ? 'border-red-500 focus:ring-1 focus:ring-red-500'
                                          : 'border-gray-300 dark:border-gray-600 focus:ring-1 focus:ring-blue-500 focus:border-blue-500'
                                      }`}
                                    >
                                      <option value="">Seleccionar...</option>
                                      {filter.options?.map((option) => (
                                        <option key={option.id} value={option.id}>
                                          {option.name}
                                        </option>
                                      ))}
                                    </select>
                                    {localErrors[filter.id] && (
                                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                        {localErrors[filter.id]}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* FOOTER - Compacto */}
              <div className="px-5 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                <div className="flex items-center justify-between gap-3">
                  {activeCount > 0 ? (
                    <button
                      onClick={handleClear}
                      className="text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium"
                    >
                      Limpiar
                    </button>
                  ) : (
                    <div></div>
                  )}
                  
                  <div className="flex gap-2">
                    <button
                      onClick={onClose}
                      className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
                    >
                      Cancelar
                    </button>
                    
                    <motion.button
                      onClick={validateAndApply}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
                    >
                      <span>Aplicar</span>
                      {activeCount > 0 && (
                        <span className="px-1.5 py-0.5 bg-white/20 rounded text-xs font-bold">
                          {activeCount}
                        </span>
                      )}
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default UnifiedSearch;