import type { RoleKey } from '../types/advisory';

export type Permission =
  | 'view_analytics'
  | 'manage_services'
  | 'manage_packages'
  | 'manage_package_enquiries'
  | 'manage_blog'
  | 'manage_testimonials'
  | 'manage_appointments'
  | 'manage_contact'
  | 'customize_brand'
  | 'manage_rbac'
  | 'export_reports'
  | 'manage_backups'
  | 'view_audit_logs';

export interface RoleDefinition {
  key: RoleKey;
  label: string;
  description: string;
  permissions: Permission[];
}

export const ROLE_DEFINITIONS: Record<RoleKey, RoleDefinition> = {
  super_admin: {
    key: 'super_admin',
    label: 'Super Admin',
    description:
      'Unrestricted governance across services, packages, editorial content, appointments, branding, RBAC team roles, encrypted backups, and security audit logs.',
    permissions: [
      'view_analytics',
      'manage_services',
      'manage_packages',
      'manage_package_enquiries',
      'manage_blog',
      'manage_testimonials',
      'manage_appointments',
      'manage_contact',
      'customize_brand',
      'manage_rbac',
      'export_reports',
      'manage_backups',
      'view_audit_logs',
    ],
  },
  content_editor: {
    key: 'content_editor',
    label: 'Content Editor',
    description:
      'Manages consulting service catalogs, advisory packages, news & blog publications, and contact page information.',
    permissions: [
      'view_analytics',
      'manage_services',
      'manage_packages',
      'manage_blog',
      'manage_testimonials',
      'manage_contact',
    ],
  },
  operations_manager: {
    key: 'operations_manager',
    label: 'Operations Manager',
    description:
      'Oversees client consultation bookings, package & contact enquiries, automated email notifications, and monthly performance exports.',
    permissions: [
      'view_analytics',
      'manage_appointments',
      'manage_package_enquiries',
      'export_reports',
      'view_audit_logs',
    ],
  },
  compliance_auditor: {
    key: 'compliance_auditor',
    label: 'Compliance Auditor',
    description:
      'Read-only compliance access to analytics, security audit trails, GDPR data exports, and encrypted backup verification.',
    permissions: [
      'view_analytics',
      'export_reports',
      'view_audit_logs',
    ],
  },
};

export const ALL_PERMISSIONS: { key: Permission; label: string }[] = [
  { key: 'view_analytics', label: 'Analytics & KPIs' },
  { key: 'manage_services', label: 'Services CRUD' },
  { key: 'manage_packages', label: 'Packages & Categories CMS' },
  { key: 'manage_package_enquiries', label: 'Package Enquiries Desk' },
  { key: 'manage_blog', label: 'Blog Publishing' },
  { key: 'manage_testimonials', label: 'Client Testimonials & Logos' },
  { key: 'manage_appointments', label: 'Bookings & Enquiries' },
  { key: 'manage_contact', label: 'Contact Page Editor' },
  { key: 'customize_brand', label: 'Logo, Header & Footer' },
  { key: 'manage_rbac', label: 'Team & RBAC Roles' },
  { key: 'export_reports', label: 'Export CSV/JSON Reports' },
  { key: 'manage_backups', label: 'Encrypted Cloud Backups' },
  { key: 'view_audit_logs', label: 'Audit & Activity Logs' },
];

export function hasPermission(role: RoleKey, permission: Permission): boolean {
  const def = ROLE_DEFINITIONS[role];
  if (!def) return false;
  return def.permissions.includes(permission);
}

export function getRoleLabel(role: RoleKey): string {
  return ROLE_DEFINITIONS[role]?.label ?? role;
}
