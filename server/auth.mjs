import { createHmac, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { getConfig } from './env.mjs';
import { hasAnyPermission, hasPermission, ROLE_PERMISSION_PRESETS } from './rbac.mjs';
import { getAdminUserByEmail, getAdminUserById } from './store.mjs';

export { hasPermission, hasAnyPermission };

let cachedSupabaseAdmin = null;
function getSupabaseAdmin() {
  const cfg = getConfig();
  if (!cfg.supabaseUrl || !cfg.supabaseServiceKey) return null;
  if (!cachedSupabaseAdmin) {
    cachedSupabaseAdmin = createClient(cfg.supabaseUrl, cfg.supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedSupabaseAdmin;
}

function toBase64Url(input) {
  return Buffer.from(input).toString('base64url');
}

function fromBase64Url(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function issueLocalToken(user) {
  const cfg = getConfig();
  const payload = {
    uid: user.id || 'user-super-admin',
    email: user.email,
    role: user.role || 'super_admin',
    iat: Date.now(),
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const sig = createHmac('sha256', cfg.sessionSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyLocalToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const cfg = getConfig();
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = createHmac('sha256', cfg.sessionSecret).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(fromBase64Url(encoded));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return {
      uid: payload.uid || 'user-super-admin',
      email: payload.email,
      role: payload.role || 'super_admin',
    };
  } catch {
    return null;
  }
}

export function extractBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

export async function verifyAdminRequest(req) {
  const cfg = getConfig();
  const token = extractBearerToken(req);
  if (!token) return null;

  if (cfg.authMode === 'supabase') {
    const supabase = getSupabaseAdmin();
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data?.user) return null;
      const email = data.user.email || cfg.adminEmail;
      const staffRecord = await getAdminUserByEmail(email);
      if (staffRecord) {
        if (!staffRecord.isActive) return null;
        return { user: staffRecord, authMode: 'supabase' };
      }
      return {
        user: {
          id: data.user.id,
          name: email.split('@')[0],
          username: email.split('@')[0],
          email,
          role: 'super_admin',
          permissions: [...ROLE_PERMISSION_PRESETS.super_admin],
          isActive: true,
        },
        authMode: 'supabase',
      };
    } catch {
      return null;
    }
  }

  const decoded = verifyLocalToken(token);
  if (!decoded) return null;

  let user = decoded.uid ? await getAdminUserById(decoded.uid) : null;
  if (!user && decoded.email) {
    user = await getAdminUserByEmail(decoded.email);
  }
  if (!user || user.isActive === false) return null;

  return { user, authMode: 'local' };
}
