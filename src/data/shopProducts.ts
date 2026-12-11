import type { DigitalProduct, DigitalProductCategory } from '../types/advisory';

export const SHOP_HERO_IMAGE =
  '/src/assets/images/shop_hero_digital_1796963438740.jpg';

export interface ShopCategoryMeta {
  id: DigitalProductCategory | 'all';
  label: string;
  shortLabel: string;
  description: string;
}

export const SHOP_CATEGORIES: ShopCategoryMeta[] = [
  {
    id: 'all',
    label: 'All Products',
    shortLabel: 'All',
    description:
      'Complete library of PDF guides, editable legal & compliance documents, software tools, and templates.',
  },
  {
    id: 'pdf',
    label: 'PDF Guides & E-Books',
    shortLabel: 'PDF Guides',
    description:
      'Step-by-step Indian compliance playbooks, grant writing masterbooks, and printable operational handbooks.',
  },
  {
    id: 'documents',
    label: 'Legal & Compliance Docs',
    shortLabel: 'Documents',
    description:
      'Ready-to-edit Word & PDF legal drafts, deeds, board resolutions, SOPs, and statutory filing vaults.',
  },
  {
    id: 'software',
    label: 'Software & Tools',
    shortLabel: 'Software',
    description:
      'Ready-to-deploy fee management, 80G donation tracking, and institutional accounting utilities.',
  },
  {
    id: 'templates',
    label: 'Templates & Models',
    shortLabel: 'Templates',
    description:
      'Investor-grade pitch decks, 5-year financial projection sheets, and DPR bank-loan project models.',
  },
];

/**
 * Legacy demo product IDs previously shipped as sample catalog items.
 * Filtered out from stale browser caches / legacy seed snapshots so only real
 * admin-published products appear in the Digital Shop.
 */
export const LEGACY_DEMO_DIGITAL_PRODUCT_IDS: ReadonlySet<string> = new Set([
  'prod-ngo-12a-80g-csr-kit',
  'prod-playschool-sop-curriculum-pack',
  'prod-business-legal-mca-vault',
  'prod-school-ngo-fee-erp-software',
  'prod-startup-pitch-financial-suite',
  'prod-csr-government-grant-masterbook',
]);

export const INITIAL_DIGITAL_PRODUCTS: DigitalProduct[] = [];
