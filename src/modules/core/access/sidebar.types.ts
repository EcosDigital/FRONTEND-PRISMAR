export interface SidebarItem {
  id: number;
  title: string;
  icon?: any;
  path?: string;
  children?: SidebarItem[];
  category?: string;
}