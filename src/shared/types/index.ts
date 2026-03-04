export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface options {
  id: number;
  name: string;
}

export interface list {
  value: number;
  label: string;
}


export interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

export interface ThemeContextType {
  theme: Theme;
  darkMode: boolean;
  toggleDarkMode: () => void;
  setTheme: (theme: Theme) => void;
}

export type Theme = 'core' | 'sales' | 'documentation' | 'education';

export interface SidebarItem {
  id: number;
  title: string;
  icon?: any;
  path?: string;
  children?: SidebarItem[];
}