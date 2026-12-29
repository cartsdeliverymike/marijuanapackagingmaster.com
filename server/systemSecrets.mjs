import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { getConfig } from './env.mjs';
import { getSupabase, readLocalDb, writeLocalDb } from './store.mjs';

const SYSTEM_SETTINGS_ROW_ID = 'default';
const ENC_PREFIX = 'enc:v1:';
const KEY_SALT = 'mpm-system-api-secrets-aes256gcm';

function deriveEncryptionKey() {
  const cfg = getConfig();
  return scryptSync(String(cfg.sessionSecret || 'mpm-local-dev-secret'), KEY_SALT, 32);
}

export function maskSecret(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (clean.length >= 10) return `${clean.slice(0, 6)}••••••••••`;
  if (clean.length >= 4) return `${clean.slice(0, 2)}••••••••`;
  return '••••••';
}

export function encryptSecret(plain) {
  const clean = String(plain || '').trim();
  if (!clean) return '';
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', deriveEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(stored) {
  const raw = String(stored || '').trim();
  if (!raw) return '';
  if (!raw.startsWith(ENC_PREFIX)) {
    return raw;
  }
  const rest = raw.slice(ENC_PREFIX.length);
  const [ivHex, tagHex, dataHex] = rest.split(':');
  if (!ivHex || !tagHex || !dataHex) return '';
  try {
    const decipher = createDecipheriv(
      'aes-256-gcm',
      deriveEncryptionKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]).toString('utf8');
    return plain.trim();
  } catch {
    return '';
  }
}

async function readStoredRecord() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('system_api_settings')
      .select('payload, updated_at')
      .eq('id', SYSTEM_SETTINGS_ROW_ID)
      .maybeSingle();
    if (!error && data && data.payload && typeof data.payload === 'object') {
      return {
        ...data.payload,
        updatedAt: data.payload.updatedAt || data.updated_at || null,
      };
    }
  }
  const db = readLocalDb();
  return db.systemSecrets && typeof db.systemSecrets === 'object' ? db.systemSecrets : {};
}

async function writeStoredRecord(record) {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('system_api_settings').upsert({
      id: SYSTEM_SETTINGS_ROW_ID,
      payload: record,
      updated_at: record.updatedAt || new Date().toISOString(),
    });
    if (error) {
      throw new Error(`Failed to persist encrypted system settings to Supabase: ${error.message}`);
    }
  }
  const db = readLocalDb();
  db.systemSecrets = record;
  writeLocalDb(db);
}

/**
 * Priority: Admin encrypted storage -> .env.local / .env environment fallback -> none.
 */
export async function getResolvedRuntimeSecrets() {
  const cfg = getConfig();
  const stored = await readStoredRecord();

  const adminGemini = decryptSecret(stored.geminiApiKeyEnc);
  const adminOpenai = decryptSecret(stored.openaiApiKeyEnc);
  const adminResend = decryptSecret(stored.resendApiKeyEnc);

  const geminiApiKey = adminGemini || cfg.geminiApiKey || '';
  const geminiSource = adminGemini ? 'admin' : cfg.geminiApiKey ? 'env' : 'none';

  const openaiApiKey = adminOpenai || cfg.openaiApiKey || '';
  const openaiSource = adminOpenai ? 'admin' : cfg.openaiApiKey ? 'env' : 'none';

  const resendApiKey = adminResend || cfg.resendApiKey || '';
  const resendSource = adminResend ? 'admin' : cfg.resendApiKey ? 'env' : 'none';

  const geminiVisionModel =
    String(stored.geminiVisionModel || '').trim() || cfg.geminiVisionModel || 'gemini-2.5-flash';
  const openaiVisionModel =
    String(stored.openaiVisionModel || '').trim() || cfg.openaiVisionModel || 'gpt-4o-mini';
  const resendFromEmail =
    String(stored.resendFromEmail || '').trim() || cfg.resendFromEmail;
  const inquiryNotifyEmail =
    String(stored.inquiryNotifyEmail || '').trim() || cfg.inquiryNotifyEmail;

  const aiVisionProvider = geminiApiKey ? 'gemini' : openaiApiKey ? 'openai' : null;
  const emailMode = resendApiKey ? 'resend' : 'simulated';

  return {
    geminiApiKey,
    geminiSource,
    hasAdminGeminiKey: Boolean(adminGemini),
    hasEnvGeminiKey: Boolean(cfg.geminiApiKey),
    geminiVisionModel,
    openaiApiKey,
    openaiSource,
    hasAdminOpenaiKey: Boolean(adminOpenai),
    hasEnvOpenaiKey: Boolean(cfg.openaiApiKey),
    openaiVisionModel,
    resendApiKey,
    resendSource,
    hasAdminResendKey: Boolean(adminResend),
    hasEnvResendKey: Boolean(cfg.resendApiKey),
    resendFromEmail,
    inquiryNotifyEmail,
    aiVisionProvider,
    emailMode,
    updatedAt: stored.updatedAt || null,
    updatedBy: stored.updatedBy || null,
  };
}

export async function getMaskedSystemSettings() {
  const resolved = await getResolvedRuntimeSecrets();
  return {
    geminiApiKeyMasked: maskSecret(resolved.geminiApiKey),
    geminiSource: resolved.geminiSource,
    hasAdminGeminiKey: resolved.hasAdminGeminiKey,
    hasEnvGeminiKey: resolved.hasEnvGeminiKey,
    geminiVisionModel: resolved.geminiVisionModel,
    openaiApiKeyMasked: maskSecret(resolved.openaiApiKey),
    openaiSource: resolved.openaiSource,
    hasAdminOpenaiKey: resolved.hasAdminOpenaiKey,
    hasEnvOpenaiKey: resolved.hasEnvOpenaiKey,
    openaiVisionModel: resolved.openaiVisionModel,
    resendApiKeyMasked: maskSecret(resolved.resendApiKey),
    resendSource: resolved.resendSource,
    hasAdminResendKey: resolved.hasAdminResendKey,
    hasEnvResendKey: resolved.hasEnvResendKey,
    resendFromEmail: resolved.resendFromEmail,
    inquiryNotifyEmail: resolved.inquiryNotifyEmail,
    aiVisionProvider: resolved.aiVisionProvider,
    emailMode: resolved.emailMode,
    updatedAt: resolved.updatedAt,
    updatedBy: resolved.updatedBy,
  };
}

function resolveUpdatedCiphertext({ existingEnc, incomingPlain, shouldClear }) {
  if (shouldClear) return '';
  const trimmed = String(incomingPlain ?? '').trim();
  if (!trimmed || trimmed.includes('•')) {
    return existingEnc || '';
  }
  return encryptSecret(trimmed);
}

export async function saveSystemSettings(payload, actor) {
  const existing = await readStoredRecord();
  const cfg = getConfig();
  const now = new Date().toISOString();

  const nextRecord = {
    geminiApiKeyEnc: resolveUpdatedCiphertext({
      existingEnc: existing.geminiApiKeyEnc,
      incomingPlain: payload?.geminiApiKey,
      shouldClear: Boolean(payload?.clearGeminiKey),
    }),
    openaiApiKeyEnc: resolveUpdatedCiphertext({
      existingEnc: existing.openaiApiKeyEnc,
      incomingPlain: payload?.openaiApiKey,
      shouldClear: Boolean(payload?.clearOpenaiKey),
    }),
    resendApiKeyEnc: resolveUpdatedCiphertext({
      existingEnc: existing.resendApiKeyEnc,
      incomingPlain: payload?.resendApiKey,
      shouldClear: Boolean(payload?.clearResendKey),
    }),
    geminiVisionModel:
      payload?.geminiVisionModel !== undefined
        ? String(payload.geminiVisionModel || '').trim() || cfg.geminiVisionModel
        : existing.geminiVisionModel || cfg.geminiVisionModel,
    openaiVisionModel:
      payload?.openaiVisionModel !== undefined
        ? String(payload.openaiVisionModel || '').trim() || cfg.openaiVisionModel
        : existing.openaiVisionModel || cfg.openaiVisionModel,
    resendFromEmail:
      payload?.resendFromEmail !== undefined
        ? String(payload.resendFromEmail || '').trim() || cfg.resendFromEmail
        : existing.resendFromEmail || cfg.resendFromEmail,
    inquiryNotifyEmail:
      payload?.inquiryNotifyEmail !== undefined
        ? String(payload.inquiryNotifyEmail || '').trim() || cfg.inquiryNotifyEmail
        : existing.inquiryNotifyEmail || cfg.inquiryNotifyEmail,
    updatedAt: now,
    updatedBy: actor?.name || actor?.username || 'Super Admin',
  };

  await writeStoredRecord(nextRecord);
  return getMaskedSystemSettings();
}
