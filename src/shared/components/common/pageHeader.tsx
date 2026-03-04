import React from "react";
import Button from "../ui/Button";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: {
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    variant?: "primary" | "secondary";
  };
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, action }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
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

        {action && (
          <Button
            text={action.label}
            icon={action.icon ? "plus" : undefined}
            variant={action.variant || "primary"}
            size="lg"
            onClick={action.onClick}
          />
        )}
      </div>
    </div>
  );
};

export default PageHeader;