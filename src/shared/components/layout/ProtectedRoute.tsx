// src/components/ProtectedRoute.tsx
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps {
  children?: React.ReactNode;
}

/**
 * Componente para proteger rutas privadas
 * 
 * Lógica:
 * 1. Si NO tiene ningún token → Redirige a "/"
 * 2. Si tiene token TEMPORAL → Redirige a "/verify-access"
 * 3. Si tiene token FINAL (user) → Permite acceso
 */
export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user, tokenTemporal, loading } = useAuth();

  // Mostrar loading mientras verifica autenticación
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  // Caso 1: No tiene ningún token → Redirigir al login
  if (!user && !tokenTemporal) {
    return <Navigate to="/" replace />;
  }

  // Caso 2: Solo tiene token temporal → Redirigir a verify-access
  if (tokenTemporal && !user) {
    return <Navigate to="/verify-access" replace />;
  }

  // Caso 3: Tiene token final (user) → Permitir acceso
  return children ? <>{children}</> : <Outlet />;
};

/**
 * Componente para rutas públicas (Login)
 * 
 * Lógica:
 * 1. Si tiene token TEMPORAL → Redirige a "/verify-access"
 * 2. Si tiene token FINAL (user) → Redirige a "/dashboard"
 * 3. Si NO tiene tokens → Permite acceso al login
 */
export const PublicRoute = ({ children }: ProtectedRouteProps) => {
  const { user, tokenTemporal, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  // Si ya está completamente autenticado, redirigir al dashboard
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  // Si tiene token temporal, redirigir a verify-access
  if (tokenTemporal) {
    return <Navigate to="/verify-access" replace />;
  }

  // Si no tiene nada, mostrar página pública (login)
  return children ? <>{children}</> : <Outlet />;
};

/**
 * Componente para la ruta de verificación de acceso
 * 
 * Lógica:
 * 1. Si NO tiene token temporal → Redirige a "/"
 * 2. Si tiene token FINAL (user) → Redirige a "/dashboard"
 * 3. Si tiene token TEMPORAL → Permite acceso
 */
export const VerifyAccessRoute = ({ children }: ProtectedRouteProps) => {
  const { user, tokenTemporal, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  // Si ya tiene token final, redirigir al dashboard
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  // Si no tiene token temporal, redirigir al login
  if (!tokenTemporal) {
    return <Navigate to="/" replace />;
  }

  // Si tiene token temporal, permitir acceso
  return children ? <>{children}</> : <Outlet />;
};