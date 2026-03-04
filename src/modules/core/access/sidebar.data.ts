import {
  HomeIcon,
  ChartBarIcon,
  CogIcon,
  UserGroupIcon,
  ShieldCheckIcon,
  IdentificationIcon,
  KeyIcon,
  ShoppingCartIcon,
} from "@heroicons/react/24/outline";

import { SidebarItem } from "./sidebar.types";

export const sidebarData: SidebarItem[] = [
  // PRINCIPAL
  {
    id: 1,
    title: "Dashboard",
    icon: HomeIcon,
    path: "/dashboard",
    category: "principal",
  },
  {
    id: 2,
    title: "Analytics",
    icon: ChartBarIcon,
    path: "",
    category: "principal",
  },

  // COMERCIAL
  

  // ADMINISTRACION
  {
    id: 4,
    title: "Configuración",
    icon: CogIcon,
    category: "Administracion",
    children: [
      {
        id: 41,
        title: "Empresas",
        path: "/config/search-company",
      },
      {
        id: 42,
        title: "Sedes",
        path: "/config/search-sedes",
      },
      {
        id: 43,
        title: "Terceros",
        icon: IdentificationIcon,
        path: "/config/search-terceros",
      },
    ],
  },
  {
    id: 5,
    title: "Seguridad",
    icon: ShieldCheckIcon,
    category: "Administracion",
    children: [
      {
        id: 51,
        title: "Usuarios",
        icon: UserGroupIcon,
        path: "/configuracion/usuarios",
      },
      {
        id: 52,
        title: "Permisos",
        icon: KeyIcon,
        path: "/configuracion/permisos",
      },
    ],
  },
];
