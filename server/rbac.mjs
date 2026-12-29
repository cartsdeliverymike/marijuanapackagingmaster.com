import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const ALL_ADMIN_PERMISSIONS = [
  'inquiries',
  'products',
  'media',
  'cad_templates',
  'site_settings',
  'trash_purge',
];

export const ROLE_PERMISSION_PRESETS = {
  super_admin: ['inquiries', 'products', 'media', 'cad_templates', 'site_settings', 'trash_purge'],
  sales_rep: ['inquiries'],
  content_editor: ['products', 'media', 'cad_templates', 'site_settings'],
};

export function hashPassword(plainPassword) {
  const pw = String(plainPassword || '');
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(pw, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plainPassword, storedHash) {
  const raw = String(storedHash || '');
  if (!raw.startsWith('scrypt$')) return false;
  const parts = raw.split('$');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = scryptSync(String(plainPassword || ''), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hasPermission(user, perm) {
  if (!user || user.isActive === false) return false;
  if (user.role === 'super_admin') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(perm);
}

export function hasAnyPermission(user, perms) {
  return perms.some((p) => hasPermission(user, p));
}

export function sanitizePermissions(role, rawPerms) {
  if (role === 'super_admin') return [...ALL_ADMIN_PERMISSIONS];
  if (!Array.isArray(rawPerms)) {
    return [...(ROLE_PERMISSION_PRESETS[role] || [])];
  }
  const allowed = new Set(ALL_ADMIN_PERMISSIONS);
  return Array.from(new Set(rawPerms.filter((p) => allowed.has(p))));
}
