// types.ts

// Para usar en api.ts:
// import { TenantRequest } from './types';

export interface EmpresaPayload {
  razon_social: string;
  nit: string;
  dv: string;
  id_tipo_empresa: number;
  id_pais: number;
  id_departamento: number;
  id_ciudad: number;
  direccion: string;
  telefono: string;
  email_contacto: string;
  subdominio: string;
}

export interface AdminPayload {
  primer_nombre: string;
  segundo_nombre: string;
  primer_apellido: string;
  segundo_apellido: string;
  email: string;
  numero_documento: string;
  password: string;
}

export interface LicenciaPayload {
  tipo: string;
  duracion_dias: number;
}

export interface TenantRequest {
  empresa: EmpresaPayload;
  admin: AdminPayload;
  licencia: LicenciaPayload;
  modulos: string[]; // Array de códigos: ["MD-003", "MD-002"]
}

// Tipos para módulos del backend
export interface ModuloBackend {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  icono: string;
  color: string;
  bg_color: string;
  border_color: string;
}

export interface CategoriaBackend {
  id_categoria: number;
  nombre_categoria: string;
  descripcion_categoria: string;
  modulos: ModuloBackend[];
}

// Tipos para el frontend
export interface Module {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
}

export interface Category {
  id: number;
  nombre: string;
  descripcion: string;
  modulos: Module[];
}