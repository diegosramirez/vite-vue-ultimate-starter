export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export interface NavigationEvent {
  page: string;
  target_href: string;
  position: number;
  label: string;
}

export interface BreadcrumbDisplayEvent {
  page: string;
  item_count: number;
  hierarchy_depth: number;
}