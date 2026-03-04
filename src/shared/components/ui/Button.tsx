import React from 'react';
import { motion } from 'framer-motion';
import { Plus, Save, RefreshCw, Check, Edit, Trash2, Download, Upload, Send, ChevronRight, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { getThemeClasses } from '../../utils/themes';

type IconType = 'plus' | 'save' | 'update' | 'check' | 'edit' | 'delete' | 'download' | 'upload' | 'send' | 'arrow' | 'close' | 'none';

interface ButtonProps {
  children?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  type?: 'button' | 'submit';
  className?: string;
  text: string;
  icon?: IconType;
  iconPosition?: 'left' | 'right';
}

const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  loading = false,
  onClick,
  type = 'button',
  className = '',
  text,
  icon = 'none',
  iconPosition = 'right'
}) => {
  const { theme } = useTheme();
  const themeClasses = getThemeClasses(theme);

  const baseClasses = "inline-flex items-center justify-center font-semibold rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group";
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm gap-1.5',
    md: 'px-5 py-2.5 text-sm gap-2',
    lg: 'px-7 py-3.5 text-base gap-2.5'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  const variantClasses = {
    primary: `bg-gradient-to-r ${themeClasses.primary} text-white shadow-md hover:shadow-xl ${themeClasses.ring} before:absolute before:inset-0 before:bg-white before:opacity-0 hover:before:opacity-10 before:transition-opacity`,
    secondary: `bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-700 ${themeClasses.ring} shadow-sm hover:shadow-md`,
    outline: `border-2 ${themeClasses.border} ${themeClasses.primaryText} hover:bg-blue-50 dark:hover:bg-blue-950/30 ${themeClasses.ring} shadow-sm hover:shadow-md`,
    ghost: `${themeClasses.primaryText} hover:bg-blue-50 dark:hover:bg-blue-900/20 ${themeClasses.ring}`,
    danger: `bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-md hover:shadow-xl focus:ring-red-500 before:absolute before:inset-0 before:bg-white before:opacity-0 hover:before:opacity-10 before:transition-opacity`,
    success: `bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-md hover:shadow-xl focus:ring-green-500 before:absolute before:inset-0 before:bg-white before:opacity-0 hover:before:opacity-10 before:transition-opacity`
  };

  const widthClass = fullWidth ? 'w-full' : '';

  const getIcon = () => {
    const iconClass = `${iconSizes[size]} transition-transform group-hover:scale-110`;
    
    switch (icon) {
      case 'plus': return <Plus className={iconClass} />;
      case 'save': return <Save className={iconClass} />;
      case 'update': return <RefreshCw className={iconClass} />;
      case 'check': return <Check className={iconClass} />;
      case 'edit': return <Edit className={iconClass} />;
      case 'delete': return <Trash2 className={iconClass} />;
      case 'download': return <Download className={iconClass} />;
      case 'upload': return <Upload className={iconClass} />;
      case 'send': return <Send className={iconClass} />;
      case 'arrow': return <ChevronRight className={iconClass} />;
      case 'close': return <X className={iconClass} />;
      default: return null;
    }
  };

  const spinnerIcon = (
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
    >
      <RefreshCw className={iconSizes[size]} />
    </motion.div>
  );

  return (
    <motion.button
      type={type}
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${widthClass} ${className}`}
      onClick={onClick}
      disabled={disabled || loading}
      whileHover={{ scale: disabled ? 1 : 1.05, y: disabled ? 0 : -3 }}
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      transition={{ duration: 0.15 }}
    >
      {loading ? (
        <>
          {spinnerIcon}
          <span>Cargando...</span>
        </>
      ) : (
        <>
          {iconPosition === 'left' && getIcon()}
          <span className="relative z-10">{text}</span>
          {iconPosition === 'right' && getIcon()}
          {children}
        </>
      )}
    </motion.button>
  );
};

export default Button;