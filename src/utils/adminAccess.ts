import type { RoleKey, TeamMember } from '../types/advisory';

export const OWNER_SUPER_ADMIN_EMAIL = 'nts2tech@gmail.com';

export interface AdminAccessRecord {
  id: string;
  email: string;
  name: string;
  role: RoleKey;
  status: 'active' | 'suspended';
  grantedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAccessEvaluation {
  allowed: boolean;
  role: RoleKey | null;
  isOwner: boolean;
  reason?: string;
}

export function normalizeAdminEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

export function isOwnerSuperAdminEmail(email: string | null | undefined): boolean {
  return normalizeAdminEmail(email) === OWNER_SUPER_ADMIN_EMAIL;
}

/**
 * Deterministic Firestore document ID matching Firestore security rules:
 * `email.lower().replace('[^a-z0-9]', '_')`
 */
export function emailToAccessDocId(email: string): string {
  return normalizeAdminEmail(email)
    .replace(/[^a-z0-9]/g, '_')
    .slice(0, 128);
}

const VALID_ROLE_KEYS: ReadonlySet<RoleKey> = new Set<RoleKey>([
  'super_admin',
  'content_editor',
  'operations_manager',
  'compliance_auditor',
]);

export function isValidRoleKey(value: unknown): value is RoleKey {
  return typeof value === 'string' && VALID_ROLE_KEYS.has(value as RoleKey);
}

/**
 * Zero-trust access evaluator for Admin Console sign-in.
 * Only `nts2tech@gmail.com` (verified) or an explicitly allowlisted email with
 * `status === 'active'` in Firestore `adminAccess/{emailDocId}` may sign in.
 */
export function evaluateAdminLoginAccess(input: {
  email: string | null | undefined;
  emailVerified: boolean;
  accessRecord?: Partial<AdminAccessRecord> | null;
}): AdminAccessEvaluation {
  const normalized = normalizeAdminEmail(input.email);

  if (!normalized || !normalized.includes('@')) {
    return {
      allowed: false,
      role: null,
      isOwner: false,
      reason: 'A verified Google account email address is required to access the Admin Console.',
    };
  }

  if (!input.emailVerified) {
    return {
      allowed: false,
      role: null,
      isOwner: false,
      reason: 'Access Denied: Your Google account email must be verified before signing in.',
    };
  }

  if (normalized === OWNER_SUPER_ADMIN_EMAIL) {
    return {
      allowed: true,
      role: 'super_admin',
      isOwner: true,
    };
  }

  const record = input.accessRecord;
  if (!record || normalizeAdminEmail(record.email) !== normalized) {
    return {
      allowed: false,
      role: null,
      isOwner: false,
      reason: `Access Denied: "${normalized}" is not authorized for the TiyaSo Admin Console. Ask the Super Admin (${OWNER_SUPER_ADMIN_EMAIL}) to add your email in Authorized Admin Access.`,
    };
  }

  if (record.status !== 'active') {
    return {
      allowed: false,
      role: null,
      isOwner: false,
      reason: `Access Suspended: Admin access for "${normalized}" is currently suspended. Contact the Super Admin (${OWNER_SUPER_ADMIN_EMAIL}).`,
    };
  }

  const resolvedRole: RoleKey = isValidRoleKey(record.role)
    ? record.role
    : 'compliance_auditor';

  return {
    allowed: true,
    role: resolvedRole,
    isOwner: false,
  };
}

export function buildOwnerTeamMember(createdAt: string): TeamMember {
  return {
    id: 'tm-owner',
    name: 'Tiyaso Super Admin',
    email: OWNER_SUPER_ADMIN_EMAIL,
    role: 'super_admin',
    department: 'Executive Governance',
    mfaEnabled: true,
    status: 'active',
    createdAt,
  };
}

/**
 * Merges Firestore `adminAccess` allowlist records with `teamMembers` metadata
 * and always keeps the permanent Owner Super Admin (`nts2tech@gmail.com`) pinned first.
 */
export function mergeAuthorizedTeamRoster(params: {
  accessRecords: AdminAccessRecord[];
  teamMetadata: TeamMember[];
  fallbackDate: string;
}): TeamMember[] {
  const metaByEmail = new Map<string, TeamMember>();
  for (const m of params.teamMetadata) {
    const key = normalizeAdminEmail(m.email);
    if (key) metaByEmail.set(key, m);
  }

  const ownerMeta = metaByEmail.get(OWNER_SUPER_ADMIN_EMAIL);
  const ownerEntry: TeamMember = {
    ...buildOwnerTeamMember(ownerMeta?.createdAt ?? params.fallbackDate),
    ...(ownerMeta
      ? {
          id: ownerMeta.id || 'tm-owner',
          name: ownerMeta.name || 'Tiyaso Super Admin',
          department: ownerMeta.department || 'Executive Governance',
          mfaEnabled: ownerMeta.mfaEnabled,
        }
      : {}),
    email: OWNER_SUPER_ADMIN_EMAIL,
    role: 'super_admin',
    status: 'active',
  };

  const rows: TeamMember[] = [ownerEntry];
  const seen = new Set<string>([OWNER_SUPER_ADMIN_EMAIL]);

  for (const rec of params.accessRecords) {
    const email = normalizeAdminEmail(rec.email);
    if (!email || seen.has(email)) continue;
    seen.add(email);
    const meta = metaByEmail.get(email);
    rows.push({
      id: meta?.id || rec.id,
      name: rec.name || meta?.name || email.split('@')[0],
      email,
      role: isValidRoleKey(rec.role) ? rec.role : 'content_editor',
      department: meta?.department || 'Authorized Admin',
      mfaEnabled: meta?.mfaEnabled ?? true,
      status: rec.status === 'suspended' ? 'suspended' : 'active',
      createdAt: rec.createdAt || meta?.createdAt || params.fallbackDate,
    });
  }

  return rows;
}
