import { Theme } from '../types';

export const themes = {
  core: {
    // Tema Corporativo - Azul profesional como dominante
    // Paleta: #1473FF, #0048CC, #0A223F, #F7FAFC, #3C4A57, Acento: #11C37A
    primary: 'from-blue-600 to-blue-700',
    primarySolid: 'bg-blue-600',
    primaryHover: 'hover:from-blue-700 hover:to-blue-800',
    primaryText: 'text-blue-600 dark:text-blue-400',
    primaryBg: 'bg-gradient-to-br from-blue-50 via-blue-50 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900',
    
    // Secondary & Surface
    secondary: 'from-slate-600 to-slate-700',
    secondaryButton: 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700',
    secondaryButtonText: 'text-slate-700 dark:text-slate-300',
    secondaryText: 'text-slate-600 dark:text-slate-300',
    
    // Card & Surface
    cardBg: 'bg-white/90 backdrop-blur-sm dark:bg-slate-850/80',
    cardBorder: 'border-slate-200/50 dark:border-slate-700/50',
    
    // Accent - Verde profesional
    accent: 'bg-emerald-50/50 dark:bg-emerald-900/20',
    accentHover: 'hover:bg-emerald-100/50 dark:hover:bg-emerald-800/30',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    
    // Utility
    mutedText: 'text-slate-500 dark:text-slate-400',
    ring: 'ring-blue-500/20 dark:ring-blue-400/30',
    border: 'border-blue-200 dark:border-blue-800',
    
    // Interactive States
    success: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30',
    warning: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-900/30',
    error: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/30'
  },
  
  sales: {
    // Tema Ventas - Empresarial, serio, orientado a datos
    // Paleta: #0E1C36, #2C3A48, #17B26A, #EED202, #E9EEF2, #FFFFFF
    primary: 'from-emerald-600 to-teal-600',
    primarySolid: 'bg-emerald-600',
    primaryHover: 'hover:from-emerald-700 hover:to-teal-700',
    primaryText: 'text-emerald-600 dark:text-emerald-400',
    primaryBg: 'bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900',
    
    // Secondary & Surface - Tonos oscuros profesionales
    secondary: 'from-slate-700 to-slate-800',
    secondaryButton: 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/50 dark:hover:bg-amber-800/50',
    secondaryButtonText: 'text-amber-900 dark:text-amber-300',
    secondaryText: 'text-slate-600 dark:text-slate-300',
    
    // Card & Surface
    cardBg: 'bg-white/95 backdrop-blur-sm dark:bg-slate-850/85',
    cardBorder: 'border-emerald-200/50 dark:border-emerald-700/50',
    
    // Accent - Amarillo para énfasis
    accent: 'bg-yellow-50/50 dark:bg-yellow-900/20',
    accentHover: 'hover:bg-yellow-100/50 dark:hover:bg-yellow-800/30',
    accentText: 'text-yellow-600 dark:text-yellow-400',
    
    // Utility
    mutedText: 'text-slate-500 dark:text-slate-400',
    ring: 'ring-emerald-500/20 dark:ring-emerald-400/30',
    border: 'border-emerald-200 dark:border-emerald-800',
    
    // Interactive States
    success: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30',
    warning: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-900/30',
    error: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/30'
  },
  
  documentation: {
    // Tema Documentación - Tonos cálidos, suaves, para lectura prolongada
    // Paleta: #F5EDE2, #FFF9F1, #A9A39A, #6E5E4A, #CFEFDF
    primary: 'from-amber-600 to-amber-700',
    primarySolid: 'bg-amber-600',
    primaryHover: 'hover:from-amber-700 hover:to-amber-800',
    primaryText: 'text-amber-600 dark:text-amber-400',
    primaryBg: 'bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900',
    
    // Secondary & Surface - Tonos cálidos
    secondary: 'from-amber-700 to-orange-700',
    secondaryButton: 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/50 dark:hover:bg-amber-800/50',
    secondaryButtonText: 'text-amber-900 dark:text-amber-300',
    secondaryText: 'text-slate-600 dark:text-slate-300',
    
    // Card & Surface
    cardBg: 'bg-white/95 backdrop-blur-sm dark:bg-slate-850/85',
    cardBorder: 'border-amber-200/50 dark:border-amber-700/50',
    
    // Accent - Verde suave
    accent: 'bg-green-50/50 dark:bg-green-900/20',
    accentHover: 'hover:bg-green-100/50 dark:hover:bg-green-800/30',
    accentText: 'text-green-600 dark:text-green-400',
    
    // Utility
    mutedText: 'text-slate-500 dark:text-slate-400',
    ring: 'ring-amber-500/20 dark:ring-amber-400/30',
    border: 'border-amber-200 dark:border-amber-800',
    
    // Interactive States
    success: 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/30',
    warning: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-900/30',
    error: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/30'
  },
  
  education: {
    // Tema Educación - Amigable, fresco, accesible para estudiantes
    // Paleta: #5DB6FF, #7EDDB9, #FFE28A, #C8B7FF, #FFFFFF
    primary: 'from-sky-500 to-cyan-500',
    primarySolid: 'bg-sky-500',
    primaryHover: 'hover:from-sky-600 hover:to-cyan-600',
    primaryText: 'text-sky-600 dark:text-sky-400',
    primaryBg: 'bg-gradient-to-br from-sky-50 via-cyan-50 to-teal-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900',
    
    // Secondary & Surface - Tonos frescos
    secondary: 'from-teal-500 to-emerald-500',
    secondaryButton: 'bg-violet-100 hover:bg-violet-200 dark:bg-violet-900/50 dark:hover:bg-violet-800/50',
    secondaryButtonText: 'text-violet-700 dark:text-violet-300',
    secondaryText: 'text-slate-600 dark:text-slate-300',
    
    // Card & Surface
    cardBg: 'bg-white/95 backdrop-blur-sm dark:bg-slate-850/85',
    cardBorder: 'border-sky-200/50 dark:border-sky-700/50',
    
    // Accent - Amarillo amigable
    accent: 'bg-yellow-50/50 dark:bg-yellow-900/20',
    accentHover: 'hover:bg-yellow-100/50 dark:hover:bg-yellow-800/30',
    accentText: 'text-yellow-600 dark:text-yellow-400',
    
    // Utility
    mutedText: 'text-slate-500 dark:text-slate-400',
    ring: 'ring-sky-500/20 dark:ring-sky-400/30',
    border: 'border-sky-200 dark:border-sky-800',
    
    // Interactive States
    success: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/30',
    warning: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-900/30',
    error: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/30'
  }
};

export const getThemeClasses = (theme: Theme) => themes[theme];

// Utility functions for dynamic theme generation
export const getThemeGradient = (theme: Theme, type: 'primary' | 'secondary' = 'primary') => {
  return themes[theme][type];
};

export const getThemeColor = (theme: Theme, element: keyof typeof themes['core']) => {
  return themes[theme][element];
};

// Component preset functions
export const getButtonStyles = (theme: Theme, variant: 'primary' | 'secondary' | 'ghost' = 'primary') => {
  const themeClasses = themes[theme];
  
  switch (variant) {
    case 'primary':
      return `bg-gradient-to-r ${themeClasses.primary} text-white font-semibold py-2 px-4 rounded-lg transition-all duration-300 hover:shadow-lg hover:scale-105 ${themeClasses.primaryHover}`;
    case 'secondary':
      return `${themeClasses.secondaryButton} ${themeClasses.secondaryButtonText} font-medium py-2 px-4 rounded-lg transition-all duration-300 hover:shadow-md`;
    case 'ghost':
      return `${themeClasses.primaryText} hover:${themeClasses.accent} font-medium py-2 px-4 rounded-lg transition-all duration-300`;
    default:
      return '';
  }
};

export const getCardStyles = (theme: Theme) => {
  const themeClasses = themes[theme];
  return `${themeClasses.cardBg} border ${themeClasses.cardBorder} rounded-xl shadow-md backdrop-blur-sm transition-all duration-300 hover:shadow-lg`;
};

export const getInputStyles = (theme: Theme) => {
  const themeClasses = themes[theme];
  return `${themeClasses.cardBg} border ${themeClasses.border} rounded-lg px-3 py-2 focus:outline-none focus:ring-2 ${themeClasses.ring} focus:border-transparent transition-all duration-200`;
};
