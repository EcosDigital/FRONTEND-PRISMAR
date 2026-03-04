import React, { useMemo } from "react";
import { motion } from "framer-motion";
import {
  DocumentTextIcon,
  UserIcon,
  CreditCardIcon,
  BuildingOfficeIcon,
  PhotoIcon,
  Cog6ToothIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import { FormTab } from "../../types/formBuilder";
import { UseFormReturn } from "react-hook-form";

interface FormTabsProps {
  tabs: FormTab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  variant?: "default" | "pills" | "underline";
  position?: "top" | "left";
  showTabNumbers?: boolean;
  formMethods: UseFormReturn<any>;
  children: (activeTab: FormTab) => React.ReactNode;
}

// Mapeo de iconos disponibles
const iconMap: Record<string, React.ComponentType<any>> = {
  document: DocumentTextIcon,
  user: UserIcon,
  card: CreditCardIcon,
  building: BuildingOfficeIcon,
  photo: PhotoIcon,
  settings: Cog6ToothIcon,
};

export const FormTabs: React.FC<FormTabsProps> = ({
  tabs,
  activeTab,
  onTabChange,
  variant = "default",
  position = "top",
  showTabNumbers = false,
  formMethods,
  children,
}) => {
  const activeTabData = useMemo(
    () => tabs.find((tab) => tab.id === activeTab) || tabs[0],
    [tabs, activeTab]
  );

  // Función para obtener errores de una tab
  const getTabErrors = (tab: FormTab) => {
    const errors = formMethods.formState.errors;
    const fieldNames = tab.rows.flatMap((row) =>
      row.columns.map((col) => col.name)
    );

    return fieldNames.filter((name) => errors[name]).length;
  };

  // Función para verificar si una tab tiene campos completados
  const getTabProgress = (tab: FormTab) => {
    const values = formMethods.watch();
    const fieldNames = tab.rows.flatMap((row) =>
      row.columns.map((col) => col.name)
    );

    const filledFields = fieldNames.filter((name) => {
      const value = values[name];
      return value !== undefined && value !== null && value !== "";
    }).length;

    return { filled: filledFields, total: fieldNames.length };
  };

  // Renderizar tab individual
  const renderTab = (tab: FormTab, index: number) => {
    const isActive = activeTab === tab.id;
    const Icon = tab.icon ? iconMap[tab.icon] : null;
    const errorCount = getTabErrors(tab);
    const progress = getTabProgress(tab);
    const hasErrors = errorCount > 0;
    const isComplete = progress.filled === progress.total && progress.total > 0;

    // Estilos según variante
    const getTabClasses = () => {
      const baseClasses =
        "relative flex items-center gap-2 px-4 py-3 font-medium transition-all duration-200 cursor-pointer";

      if (variant === "pills") {
        return `${baseClasses} rounded-lg ${
          isActive
            ? "bg-blue-600 dark:bg-blue-500 text-white shadow-lg scale-105"
            : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
        } ${tab.disabled ? "opacity-50 cursor-not-allowed" : ""}`;
      }

      if (variant === "underline") {
        return `${baseClasses} border-b-2 ${
          isActive
            ? "border-blue-600 dark:border-blue-400 text-blue-700 dark:text-blue-300 font-bold"
            : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
        } ${tab.disabled ? "opacity-50 cursor-not-allowed" : ""}`;
      }

      // default variant
      return `${baseClasses} rounded-t-lg border-2 border-b-0 ${
        isActive
          ? "bg-white dark:bg-gray-800 border-blue-500 dark:border-blue-400 text-blue-700 dark:text-blue-300 font-bold shadow-md"
          : "bg-gray-50 dark:bg-gray-900 border-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
      } ${tab.disabled ? "opacity-50 cursor-not-allowed" : ""}`;
    };

    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => !tab.disabled && onTabChange(tab.id)}
        disabled={tab.disabled}
        className={getTabClasses()}
      >
        {/* Número de tab (opcional) */}
        {showTabNumbers && (
          <span
            className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
              isActive ? "bg-white/20" : "bg-gray-200 dark:bg-gray-700"
            }`}
          >
            {index + 1}
          </span>
        )}

        {/* Icono */}
        {Icon && <Icon className="w-5 h-5" />}

        {/* Label */}
        <span className="text-sm">{tab.label}</span>

        {/* Badge */}
        {tab.badge && (
          <span className="ml-2 px-2 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs rounded-full">
            {tab.badge}
          </span>
        )}

        {/* Estado visual */}
        <div className="ml-auto flex items-center gap-1">
          {hasErrors && (
            <ExclamationCircleIcon className="w-4 h-4 text-red-500" />
          )}
          {!hasErrors && isComplete && (
            <CheckCircleIcon className="w-4 h-4 text-green-500" />
          )}
        </div>

        {/* Indicador de tab activa (underline variant) */}
        {variant === "underline" && isActive && (
          <motion.div
            layoutId="activeTab"
            className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500"
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          />
        )}
      </button>
    );
  };

  // Layout horizontal (top)
  if (position === "top") {
    return (
      <div className="space-y-4">
        {/* Tabs Header */}
        <div
          className={`flex gap-2 ${
            variant === "default"
              ? "border-b-2 border-gray-300 dark:border-gray-700"
              : ""
          }`}
        >
          {tabs.map((tab, index) => renderTab(tab, index))}
        </div>

        {/* Tab Description */}
        {activeTabData.description && (
          <div className="px-4 py-2 bg-blue-50 dark:bg-blue-950/20 border-l-4 border-blue-500 rounded">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              {activeTabData.description}
            </p>
          </div>
        )}

        {/* Tab Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {children(activeTabData)}
        </motion.div>
      </div>
    );
  }

  // Layout vertical (left)
  return (
    <div className="flex gap-6">
      {/* Tabs Sidebar */}
      <div className="w-64 flex-shrink-0 space-y-2">
        {tabs.map((tab, index) => renderTab(tab, index))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-w-0">
        {activeTabData.description && (
          <div className="mb-4 px-4 py-2 bg-blue-50 dark:bg-blue-950/20 border-l-4 border-blue-500 rounded">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              {activeTabData.description}
            </p>
          </div>
        )}

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {children(activeTabData)}
        </motion.div>
      </div>
    </div>
  );
};
