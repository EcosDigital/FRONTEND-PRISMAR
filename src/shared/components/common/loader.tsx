import React from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LoadingOverlayProps {
  isVisible: boolean;
  title?: string;
  description?: string;
  logoSize?: number;
}

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  title = "Procesando",
  description = "Por favor espera un momento...",
  logoSize = 120,
}) => {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ backdropFilter: "blur(8px)" }}
        >
          {/* Fondo oscuro desenfocado */}
          <div className="absolute inset-0 bg-black/40" />

          {/* Contenedor del loader */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: "spring", damping: 20 }}
            className="relative z-10 bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-2xl border border-gray-200 dark:border-gray-800"
          >
            {/* Logo animado */}
            <div className="flex flex-col items-center gap-6">
              <motion.div
                animate={{
                  scale: [1, 1.05, 1],
                  rotate: [0, 5, -5, 0],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="relative"
              >
                {/* Logo SVG de ecosistemadigital */}
                <svg
                  width={logoSize}
                  height={logoSize}
                  viewBox="0 0 200 200"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Círculo exterior */}
                  <motion.circle
                    cx="100"
                    cy="100"
                    r="90"
                    stroke="currentColor"
                    strokeWidth="3"
                    className="text-blue-500"
                    fill="none"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />

                  {/* Nodos de red */}
                  <circle cx="100" cy="100" r="8" className="fill-blue-500" />
                  <circle cx="60" cy="70" r="6" className="fill-blue-400" />
                  <circle cx="140" cy="70" r="6" className="fill-blue-400" />
                  <circle cx="70" cy="130" r="6" className="fill-blue-400" />
                  <circle cx="130" cy="130" r="6" className="fill-blue-400" />

                  {/* Líneas de conexión */}
                  <line
                    x1="100"
                    y1="100"
                    x2="60"
                    y2="70"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-blue-400"
                    opacity="0.6"
                  />
                  <line
                    x1="100"
                    y1="100"
                    x2="140"
                    y2="70"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-blue-400"
                    opacity="0.6"
                  />
                  <line
                    x1="100"
                    y1="100"
                    x2="70"
                    y2="130"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-blue-400"
                    opacity="0.6"
                  />
                  <line
                    x1="100"
                    y1="100"
                    x2="130"
                    y2="130"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-blue-400"
                    opacity="0.6"
                  />
                </svg>

                {/* Spinner rotatorio */}
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="absolute inset-0 border-4 border-transparent border-t-blue-500 rounded-full"
                />
              </motion.div>

              {/* Texto */}
              <div className="text-center">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  {title}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {description}
                </p>
              </div>

              {/* Puntos animados */}
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={{
                      y: [0, -10, 0],
                    }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      delay: i * 0.2,
                    }}
                    className="w-2 h-2 bg-blue-500 rounded-full"
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LoadingOverlay;