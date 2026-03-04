import React, { createContext, useContext, useState, ReactNode } from 'react';
import {ModuleAllUserApi} from '../../modules/core/access/api';

// Interface según estructura real del backend
interface ModuloBackend {
  id: number;
  icon?: string;
  title: string;
  bg_color?: string;
  br_color?: string;
  children?: ModuloBackend[];
  path?: string;
}

interface AccessResponse {
  id: number;
  id_rol: number;
  json_access: ModuloBackend[];
}

interface ModuleContextType {
  modulos: ModuloBackend[];
  moduloActivo: ModuloBackend | null;
  opcionesMenu: ModuloBackend[];
  loading: boolean;
  error: string | null;
  modulosCargados: boolean;
  setModuloActivo: (modulo: ModuloBackend) => void;
  cargarModulos: () => Promise<void>;
}

const ModuleContext = createContext<ModuleContextType | undefined>(undefined);

export const useModule = () => {
  const context = useContext(ModuleContext);
  if (!context) {
    throw new Error('useModule debe usarse dentro de ModuleProvider');
  }
  return context;
};

interface ModuleProviderProps {
  children: ReactNode;
}

export const ModuleProvider: React.FC<ModuleProviderProps> = ({ children }) => {
  const [modulos, setModulos] = useState<ModuloBackend[]>([]);
  const [moduloActivo, setModuloActivoState] = useState<ModuloBackend | null>(null);
  const [opcionesMenu, setOpcionesMenu] = useState<ModuloBackend[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [modulosCargados, setModulosCargados] = useState<boolean>(false);

  // Cargar módulos contratados desde el backend
  const cargarModulos = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await ModuleAllUserApi()
      
      const responseData: AccessResponse = response.data.data || response.data;

      // Extraer el array de módulos desde json_access
      const modulosData: ModuloBackend[] = responseData.json_access || [];
      
      setModulos(modulosData);
      setModulosCargados(true); // Marcar que ya se intentó cargar
      setLoading(false);
    } catch (err: any) {
      console.error('Error cargando módulos:', err);
      setError(err.response?.data?.message || 'No se pudieron cargar los módulos');
      setModulosCargados(true); // También marcar en caso de error para evitar reintentos infinitos
      setLoading(false);
    }
  };

  // Al seleccionar un módulo, sus children se convierten en las opciones de menú
  const setModuloActivo = (modulo: ModuloBackend) => {
    setModuloActivoState(modulo);
    setOpcionesMenu(modulo.children || []);
  };


  const value: ModuleContextType = {
    modulos,
    moduloActivo,
    opcionesMenu,
    loading,
    error,
    modulosCargados,
    setModuloActivo,
    cargarModulos,
  };

  return (
    <ModuleContext.Provider value={value}>
      {children}
    </ModuleContext.Provider>
  );
};