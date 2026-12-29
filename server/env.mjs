import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = resolve(__dirname, '..');

function loadDotEnv() {
  for (const filename of ['.env.local', '.env']) {
    const envPath = resolve(ROOT_DIR, filename);
    if (!existsSync(envPath)) continue;
    const raw = readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex <= 0) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      let val = trimmed.slice(eqIndex + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

loadDotEnv();

function isPlaceholder(val) {
  if (!val) return true;
  const lower = val.toLowerCase();
  return (
    lower.includes('your-project.supabase.co') ||
    lower.includes('your-supabase-') ||
    lower.includes('re_xxxxxxxx') ||
    lower.includes('your-gemini-') ||
    lower.includes('sk-xxxxxxxx') ||
    lower.includes('your-github-webhook-') ||
    lower.includes('replace-with-strong-random')
  );
}

export function getConfig() {
  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const resendApiKey = process.env.RESEND_API_KEY || '';
  const resendFromEmail =
    process.env.RESEND_FROM_EMAIL || 'MPM Engineering Desk <onboarding@resend.dev>';
  const inquiryNotifyEmail =
    process.env.INQUIRY_NOTIFY_EMAIL || 'sales@marijuanapackagingmaster.com';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@marijuanapackagingmaster.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'mpm-factory-admin';
  const sessionSecret =
    process.env.ADMIN_SESSION_SECRET || 'mpm-local-dev-session-secret-change-me';
  const port = Number(process.env.PORT || 3001);
  const geminiApiKey = process.env.GEMINI_API_KEY || '';
  const geminiVisionModel = process.env.GEMINI_VISION_MODEL || 'gemini-2.5-flash';
  const openaiApiKey = process.env.OPENAI_API_KEY || '';
  const openaiVisionModel = process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini';
  const githubWebhookSecret = process.env.GITHUB_WEBHOOK_SECRET || '';

  const hasSupabase = !isPlaceholder(supabaseUrl) && !isPlaceholder(supabaseServiceKey);
  const hasResend = !isPlaceholder(resendApiKey);
  const hasGemini = !isPlaceholder(geminiApiKey);
  const hasOpenAI = !isPlaceholder(openaiApiKey);
  const hasGithubWebhookSecret = !isPlaceholder(githubWebhookSecret);

  return {
    port,
    supabaseUrl: hasSupabase ? supabaseUrl : '',
    supabaseServiceKey: hasSupabase ? supabaseServiceKey : '',
    resendApiKey: hasResend ? resendApiKey : '',
    resendFromEmail,
    inquiryNotifyEmail,
    adminEmail,
    adminPassword,
    sessionSecret,
    geminiApiKey: hasGemini ? geminiApiKey : '',
    geminiVisionModel,
    openaiApiKey: hasOpenAI ? openaiApiKey : '',
    openaiVisionModel,
    githubWebhookSecret: hasGithubWebhookSecret ? githubWebhookSecret : '',
    aiVisionProvider: hasGemini ? 'gemini' : hasOpenAI ? 'openai' : null,
    storageMode: hasSupabase ? 'supabase' : 'local',
    emailMode: hasResend ? 'resend' : 'simulated',
    authMode: hasSupabase ? 'supabase' : 'local',
    isDefaultLocalCreds:
      !hasSupabase &&
      !process.env.ADMIN_EMAIL &&
      !process.env.ADMIN_PASSWORD,
  };
}
