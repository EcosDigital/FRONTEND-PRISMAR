import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { signinApi, AccessApi, verifyTokenApi, logoutApi } from "../../modules/core/auth/api";
import { darDeBajaDispositivoPush } from "../../modules/core/notificaciones/push";

interface User {
  id: number;
  email: string;
  nombre: string;
  // otros campos que te devuelva verifyTokenApi
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  tokenTemporal: string | null;
  signin: (email: string, password: string) => Promise<void>;
  selectAccess: (id_empresa: number, id_sede?: number) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [tokenTemporal, setTokenTemporal] = useState<string | null>(null);

  // Verificar si hay token definitivo al iniciar app
  useEffect(() => {
    const checkToken = async () => {
      try {
        const data = await verifyTokenApi();
        setUser(data.user);
      } catch (err) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkToken();
  }, []);

  const signin = async (email: string, password: string) => {
    setLoading(true);
    try {
      const data = await signinApi({ email, password });
      // asumimos que backend devuelve token temporal
      setTokenTemporal(data.message); 
    } finally {
      setLoading(false);
    }
  };

  const selectAccess = async (id_empresa: number, id_sede?: number) => {
    setLoading(true);
    try {
      await AccessApi({ id_empresa, id_sede });

      const data = await verifyTokenApi();
      setUser(data.user);
      setTokenTemporal(null); 
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      // antes de cerrar la sesión: la baja necesita la sesión activa
      await darDeBajaDispositivoPush();
      await logoutApi();
      setUser(null);
      setTokenTemporal(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, tokenTemporal, signin, selectAccess, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
