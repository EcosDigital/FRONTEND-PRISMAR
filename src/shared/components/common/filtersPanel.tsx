import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { XMarkIcon, FunnelIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterConfig {
  id: string;
  label: string;
  type: 'select' | 'range' | 'checkbox';
  options?: FilterOption[];
  min?: number;
  max?: number;
  value?: any;
}

interface FiltersPanelProps {
  isOpen: boolean;
  filters: FilterConfig[];
  onFilterChange: (filterId: string, value: any) => void;
  onClearFilters: () => void;
  onApplyFilters: () => void;
}

const FiltersPanel: React.FC<FiltersPanelProps> = ({
  isOpen,
  filters,
  onFilterChange,
  onClearFilters,
  onApplyFilters
}) => {
  const hasActiveFilters = filters.some(filter => {
    if (filter.type === 'select') return filter.value && filter.value !== '';
    if (filter.type === 'range') return filter.value && filter.value !== filter.min;
    return false;
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="overflow-hidden"
        >
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-xl sm:rounded-2xl p-4 sm:p-6 border-2 border-gray-200 dark:border-gray-700 shadow-lg">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <FunnelIcon className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                    Filtros Avanzados
                  </h3>
                  {hasActiveFilters && (
                    <p className="text-xs sm:text-sm text-blue-600 dark:text-blue-400 font-medium">
                      Filtros activos
                    </p>
                  )}
                </div>
              </div>
              
              {hasActiveFilters && (
                <motion.button
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onClearFilters}
                  className="text-xs sm:text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-semibold transition-colors flex items-center gap-1 sm:gap-2 px-3 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <XMarkIcon className="w-4 h-4" />
                  <span className="hidden xs:inline">Limpiar todo</span>
                </motion.button>
              )}
            </div>

            {/* Filtros Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 mb-5 sm:mb-6">
              {filters.map((filter, index) => (
                <motion.div
                  key={filter.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="space-y-2"
                >
                  <label className="flex items-center justify-between text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
                    <span>{filter.label}</span>
                    {filter.value && filter.value !== '' && filter.value !== filter.min && (
                      <CheckCircleIcon className="w-4 h-4 text-green-500" />
                    )}
                  </label>
                  
                  {filter.type === 'select' && (
                    <div className="relative">
                      <select
                        value={filter.value || ''}
                        onChange={(e) => onFilterChange(filter.id, e.target.value)}
                        className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 dark:border-gray-600 rounded-lg sm:rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400 transition-all appearance-none cursor-pointer shadow-sm hover:shadow-md"
                      >
                        <option value="">Todos</option>
                        {filter.options?.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  )}

                  {filter.type === 'range' && (
                    <div className="space-y-3">
                      <div className="relative pt-1">
                        <input
                          type="range"
                          min={filter.min}
                          max={filter.max}
                          value={filter.value || filter.min}
                          onChange={(e) => onFilterChange(filter.id, e.target.value)}
                          className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-500"
                          style={{
                            background: `linear-gradient(to right, rgb(37, 99, 235) 0%, rgb(37, 99, 235) ${((filter.value || filter.min) - (filter.min || 0)) / ((filter.max || 100) - (filter.min || 0)) * 100}%, rgb(229, 231, 235) ${((filter.value || filter.min) - (filter.min || 0)) / ((filter.max || 100) - (filter.min || 0)) * 100}%, rgb(229, 231, 235) 100%)`
                          }}
                        />
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                          {filter.min}
                        </span>
                        <motion.span
                          key={filter.value}
                          initial={{ scale: 1.2 }}
                          animate={{ scale: 1 }}
                          className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs sm:text-sm font-bold shadow-sm"
                        >
                          {filter.value || filter.min}
                        </motion.span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                          {filter.max}
                        </span>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>

            {/* Botones de acción */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 pt-4 border-t-2 border-gray-200 dark:border-gray-700">
              <motion.button
                onClick={onClearFilters}
                whileTap={{ scale: 0.98 }}
                className="flex-1 sm:flex-none px-5 sm:px-6 py-3 sm:py-3.5 border-2 border-gray-300 dark:border-gray-600 rounded-lg sm:rounded-xl text-gray-700 dark:text-gray-300 font-semibold text-sm sm:text-base hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 transition-all shadow-sm hover:shadow-md"
              >
                Cancelar
              </motion.button>
              
              <motion.button
                onClick={onApplyFilters}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 px-6 sm:px-8 py-3 sm:py-3.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 active:from-blue-800 active:to-blue-900 text-white rounded-lg sm:rounded-xl font-bold text-sm sm:text-base shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/50 transition-all flex items-center justify-center gap-2"
              >
                <FunnelIcon className="w-5 h-5" />
                <span>Aplicar Filtros</span>
                {hasActiveFilters && (
                  <span className="px-2 py-0.5 bg-white/20 rounded-full text-xs font-bold">
                    {filters.filter(f => f.value && f.value !== '' && f.value !== f.min).length}
                  </span>
                )}
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FiltersPanel;