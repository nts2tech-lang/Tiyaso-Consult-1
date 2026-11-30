import { BreadcrumbNavigation } from './BreadcrumbNavigation';
import type { BreadcrumbItem } from '../utils/seo';

interface BreadcrumbsProps {
  items?: BreadcrumbItem[];
  variant?: 'bar' | 'dark' | 'light';
}

export function Breadcrumbs({ items, variant = 'dark' }: BreadcrumbsProps) {
  return <BreadcrumbNavigation items={items} variant={variant} />;
}
