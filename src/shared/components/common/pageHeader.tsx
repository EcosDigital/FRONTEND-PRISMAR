import React from "react";

interface PageHeaderAction {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  variant?: "primary" | "secondary" | "success" | "danger" | "warning";
  className?: string;
  disabled?: boolean;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: PageHeaderAction;
  actions?: PageHeaderAction[];
}

// ─── Estilos por variante ─────────────────────────────────────────────────────
//
// Todos los botones comparten la misma base compacta (px-4 py-2, rounded-xl,
// text-sm) para mantener armonía visual en el PageHeader. El botón "primary"
// sigue siendo el CTA dominante gracias a su color azul, no a su tamaño.
// Ya no se delega a <Button size="lg"> para ninguna variante.

const BASE =
  "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold " +
  "transition-all duration-150 active:scale-[0.97] whitespace-nowrap " +
  "disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none";

const VARIANT_CLASSES: Record<string, string> = {
  // Azul principal
  primary: `${BASE} bg-blue-600 hover:bg-blue-700 active:bg-blue-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white shadow-sm shadow-blue-200 dark:shadow-blue-900/30`,
  // Amarillo — Descargar PUC
  warning: `${BASE} bg-amber-400 hover:bg-amber-500 active:bg-amber-600 dark:bg-amber-400 dark:hover:bg-amber-300 text-amber-950 shadow-sm shadow-amber-200 dark:shadow-amber-900/30`,
  // Verde — Carga masiva PUC
  success: `${BASE} bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white shadow-sm shadow-emerald-200 dark:shadow-emerald-900/30`,
  // Rojo
  danger:  `${BASE} bg-red-500 hover:bg-red-600 active:bg-red-700 text-white shadow-sm shadow-red-200 dark:shadow-red-900/30`,
  // Outline neutro
  secondary: `${BASE} border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200`,
};

// ─── Componente ───────────────────────────────────────────────────────────────

const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, action, actions }) => {
  const resolvedActions: PageHeaderAction[] = actions
    ? actions
    : action
    ? [action]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

        {/* Título y subtítulo */}
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
            {title}
          </h1>
          {subtitle && (
            <p className="text-gray-600 dark:text-gray-400 mt-2 text-lg">
              {subtitle}
            </p>
          )}
        </div>

        {/* Acciones */}
        {resolvedActions.length > 0 && (
          <div className="flex items-center gap-2.5 flex-wrap lg:flex-nowrap">
            {resolvedActions.map((act, idx) => {
              const Icon = act.icon;
              const cls  = act.className ?? VARIANT_CLASSES[act.variant ?? "primary"];

              return (
                <button
                  key={idx}
                  onClick={act.onClick}
                  disabled={act.disabled}
                  className={cls}
                >
                  {Icon && <Icon className="h-4 w-4 shrink-0" />}
                  {act.label}
                </button>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
};

export default PageHeader;