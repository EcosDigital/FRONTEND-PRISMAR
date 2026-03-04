import React from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export type ToastType = "success" | "error" | "warning" | "info";

interface ToastProps {
  isVisible: boolean;
  type: ToastType;
  title: string;
  message: string;
  duration?: number;
  onClose: () => void;
  position?: "top-right" | "top-left" | "bottom-right" | "bottom-left" | "top-center" | "bottom-center";
}

const Toast: React.FC<ToastProps> = ({
  isVisible,
  type,
  title,
  message,
  duration = 5000,
  onClose,
  position = "top-center",
}) => {
  // Configuración de estilos según el tipo
  const toastConfig = {
    success: {
      icon: CheckCircleIcon,
      borderColor: "border-green-500",
      bgColor: "bg-green-100 dark:bg-green-950/30",
      iconColor: "text-green-600 dark:text-green-400",
      progressColor: "bg-green-500",
    },
    error: {
      icon: XCircleIcon,
      borderColor: "border-red-500",
      bgColor: "bg-red-100 dark:bg-red-950/30",
      iconColor: "text-red-600 dark:text-red-400",
      progressColor: "bg-red-500",
    },
    warning: {
      icon: ExclamationTriangleIcon,
      borderColor: "border-yellow-500",
      bgColor: "bg-yellow-100 dark:bg-yellow-950/30",
      iconColor: "text-yellow-600 dark:text-yellow-400",
      progressColor: "bg-yellow-500",
    },
    info: {
      icon: InformationCircleIcon,
      borderColor: "border-blue-500",
      bgColor: "bg-blue-100 dark:bg-blue-950/30",
      iconColor: "text-blue-600 dark:text-blue-400",
      progressColor: "bg-blue-500",
    },
  };

  const config = toastConfig[type];
  const Icon = config.icon;

  // Configuración de alineación según posición
  const alignmentClasses = {
    "top-right": "items-start justify-end pt-4 pr-4",
    "top-left": "items-start justify-start pt-4 pl-4",
    "bottom-right": "items-end justify-end pb-4 pr-4",
    "bottom-left": "items-end justify-start pb-4 pl-4",
    "top-center": "items-start justify-center pt-4",
    "bottom-center": "items-end justify-center pb-4",
  };

  // Animaciones según posición
  const getAnimationVariants = () => {
    if (position.includes("top")) {
      return { 
        initial: { opacity: 0, y: -50, scale: 0.95 }, 
        animate: { opacity: 1, y: 0, scale: 1 }, 
        exit: { opacity: 0, y: -20, scale: 0.95 } 
      };
    }
    return { 
      initial: { opacity: 0, y: 50, scale: 0.95 }, 
      animate: { opacity: 1, y: 0, scale: 1 }, 
      exit: { opacity: 0, y: 20, scale: 0.95 } 
    };
  };

  const variants = getAnimationVariants();

  // Auto-cerrar después de la duración
  React.useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, duration, onClose]);

  const toastContent = (
    <AnimatePresence>
      {isVisible && (
        // Contenedor fijo que cubre toda la pantalla (pointer-events-none para no bloquear clicks)
        <div className={`fixed inset-0 pointer-events-none z-[9999] flex ${alignmentClasses[position]}`}>
          <motion.div
            {...variants}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="pointer-events-auto" // Solo el toast puede recibir clicks
          >
            <div className={`bg-white dark:bg-gray-900 border-l-4 ${config.borderColor} rounded-lg shadow-2xl p-4 flex items-start gap-3 min-w-[320px] max-w-md`}>
              {/* Icono */}
              <div className="flex-shrink-0">
                <div className={`w-10 h-10 ${config.bgColor} rounded-full flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${config.iconColor}`} />
                </div>
              </div>

              {/* Contenido */}
              <div className="flex-1 pt-0.5">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                  {title}
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {message}
                </p>
              </div>

              {/* Botón cerrar */}
              <button
                onClick={onClose}
                className="flex-shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Barra de progreso */}
            {duration > 0 && (
              <motion.div
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: duration / 1000, ease: "linear" }}
                className={`h-1 ${config.progressColor} rounded-b-lg`}
              />
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  // Renderizar usando Portal en el body
  return createPortal(toastContent, document.body);
};

export default Toast;

// ========================================
// HOOK PERSONALIZADO PARA USAR TOAST
// ========================================

import { useState, useCallback } from "react";

interface ToastState {
  isVisible: boolean;
  type: ToastType;
  title: string;
  message: string;
}

export const useToast = () => {
  const [toast, setToast] = useState<ToastState>({
    isVisible: false,
    type: "info",
    title: "",
    message: "",
  });

  const showToast = useCallback(
    (type: ToastType, title: string, message: string) => {
      setToast({
        isVisible: true,
        type,
        title,
        message,
      });
    },
    []
  );

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, isVisible: false }));
  }, []);

  return {
    toast,
    showToast,
    hideToast,
  };
};