import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface TableColumn {
  key: string;
  label: string;
  render?: (value: any, row: any) => React.ReactNode;
  sortable?: boolean;
  priority?: 'high' | 'medium' | 'low';
}

export interface TableAction {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onClick: (row: any) => void;
  variant?: 'primary' | 'danger' | 'secondary';
  show?: (row: any) => boolean;
}

interface DataTableProps {
  columns: TableColumn[];
  data: any[];
  actions?: TableAction[];
  isLoading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: any) => void;
  itemsPerPage?: number;
  pageSizeOptions?: number[];
  showPagination?: boolean;
}

const DataTable: React.FC<DataTableProps> = ({
  columns,
  data,
  actions = [],
  isLoading = false,
  emptyMessage = "No hay datos disponibles",
  onRowClick,
  itemsPerPage = 10,
  pageSizeOptions = [5, 10, 20, 50],
  showPagination = true
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(itemsPerPage);
  const [isMobile, setIsMobile] = useState(false);
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const paginatedData = useMemo(() => {
    if (!showPagination) return data;
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return data.slice(startIndex, endIndex);
  }, [data, currentPage, pageSize, showPagination]);

  const totalPages = Math.ceil(data.length / pageSize);
  const startItem = data.length > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endItem = Math.min(currentPage * pageSize, data.length);

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    setExpandedRow(null);
  };

  const getActionClasses = (variant: string = 'primary') => {
    const variants = {
      primary: 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20',
      danger: 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20',
      secondary: 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
    };
    return variants[variant as keyof typeof variants] || variants.primary;
  };

  const priorityColumns = columns.filter(col => col.priority === 'high' || !col.priority);
  const secondaryColumns = columns.filter(col => col.priority === 'medium' || col.priority === 'low');

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-3 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Cargando...</p>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
        </div>
        <p className="text-gray-500 dark:text-gray-400">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* VISTA MÓVIL - Cards limpias */}
      {isMobile ? (
        <div className="space-y-3">
          <AnimatePresence mode="wait">
            {paginatedData.map((row, index) => (
              <motion.div
                key={row.id || index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: index * 0.03 }}
                className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <div 
                  onClick={() => onRowClick?.(row)}
                  className={`space-y-2.5 ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {priorityColumns.map((column) => (
                    <div key={column.key} className="flex justify-between gap-3">
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        {column.label}
                      </span>
                      <div className="text-sm text-gray-900 dark:text-gray-100 text-right font-medium">
                        {column.render ? column.render(row[column.key], row) : row[column.key]}
                      </div>
                    </div>
                  ))}
                  
                  {secondaryColumns.length > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedRow(expandedRow === index ? null : index);
                      }}
                      className="w-full pt-2 text-xs text-blue-600 dark:text-blue-400 font-medium flex items-center justify-center gap-1"
                    >
                      <span>{expandedRow === index ? 'Ocultar' : 'Ver más'}</span>
                      <motion.div
                        animate={{ rotate: expandedRow === index ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </motion.div>
                    </button>
                  )}
                </div>

                <AnimatePresence>
                  {expandedRow === index && secondaryColumns.length > 0 && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="pt-3 mt-3 border-t border-gray-100 dark:border-gray-700 space-y-2.5 overflow-hidden"
                    >
                      {secondaryColumns.map((column) => (
                        <div key={column.key} className="flex justify-between gap-3">
                          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            {column.label}
                          </span>
                          <div className="text-sm text-gray-900 dark:text-gray-100 text-right">
                            {column.render ? column.render(row[column.key], row) : row[column.key]}
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {actions.length > 0 && (
                  <div className="pt-3 mt-3 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex gap-2">
                      {actions.map((action, actionIndex) => {
                        if (action.show && !action.show(row)) return null;
                        const Icon = action.icon;
                        return (
                          <button
                            key={actionIndex}
                            type='button'
                            onClick={(e) => {
                              e.stopPropagation();
                              action.onClick(row);
                            }}

                            className={`flex-1 px-3 py-2 rounded-md ${getActionClasses(action.variant)} transition-colors text-sm font-medium flex items-center justify-center gap-1.5`}
                          >
                            {Icon && <Icon className="w-4 h-4" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        /* VISTA DESKTOP - Tabla minimalista y elegante */
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      className="px-6 py-3.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide"
                    >
                      {column.label}
                    </th>
                  ))}
                  {actions.length > 0 && (
                    <th className="px-6 py-3.5 text-right text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                      Acciones
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="wait">
                  {paginatedData.map((row, index) => (
                    <motion.tr
                      key={row.id || index}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: index * 0.02 }}
                      onClick={() => onRowClick?.(row)}
                      className={`border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors ${
                        onRowClick ? 'cursor-pointer' : ''
                      }`}
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100"
                        >
                          {column.render ? column.render(row[column.key], row) : row[column.key]}
                        </td>
                      ))}
                      {actions.length > 0 && (
                        <td className="px-6 py-4 text-sm">
                          <div className="flex items-center justify-end gap-2">
                            {actions.map((action, actionIndex) => {
                              if (action.show && !action.show(row)) return null;
                              const Icon = action.icon;
                              return (
                                <button
                                  key={actionIndex}
                                  type='button'
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    action.onClick(row);
                                  }}
                                  className={`px-3 py-1.5 rounded-md ${getActionClasses(action.variant)} transition-colors text-sm font-medium flex items-center gap-1.5`}
                                  title={action.label}
                                >
                                  {Icon && <Icon className="w-4 h-4" />}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      )}
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {/* PAGINADOR COMO FOOTER - Minimalista y elegante */}
          {showPagination && totalPages > 1 && (
            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Info de registros */}
                <div className="flex items-center gap-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <span className="font-medium text-gray-900 dark:text-gray-100">{startItem}-{endItem}</span>
                    <span className="mx-1.5">de</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100">{data.length}</span>
                  </p>
                  
                  <select
                    value={pageSize}
                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                    className="text-sm border-0 bg-transparent text-gray-600 dark:text-gray-400 font-medium focus:ring-2 focus:ring-blue-500 rounded-md cursor-pointer hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
                  >
                    {pageSizeOptions.map((size) => (
                      <option key={size} value={size}>{size} por página</option>
                    ))}
                  </select>
                </div>

                {/* Navegación */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                      currentPage === 1
                        ? 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 hover:shadow-sm'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Anterior</span>
                  </button>

                  <div className="flex items-center gap-1 px-3">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {currentPage}
                    </span>
                    <span className="text-sm text-gray-400 dark:text-gray-500 mx-1">/</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {totalPages}
                    </span>
                  </div>

                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                      currentPage === totalPages
                        ? 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 hover:shadow-sm'
                    }`}
                  >
                    <span className="hidden sm:inline">Siguiente</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PAGINADOR MÓVIL - Solo si no está en la tabla */}
      {isMobile && showPagination && totalPages > 1 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
          <div className="flex flex-col gap-3">
            {/* Info */}
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">
                <span className="font-medium text-gray-900 dark:text-gray-100">{startItem}-{endItem}</span>
                <span className="mx-1">de</span>
                <span className="font-medium text-gray-900 dark:text-gray-100">{data.length}</span>
              </span>
              
              <select
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="text-xs border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-md px-2 py-1 font-medium"
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>

            {/* Navegación */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                  currentPage === 1
                    ? 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>

              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {currentPage} / {totalPages}
              </div>

              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                  currentPage === totalPages
                    ? 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                Siguiente
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataTable;