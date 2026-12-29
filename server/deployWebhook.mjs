import { spawn } from 'node:child_process';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT_DIR } from './env.mjs';

const ALLOWED_BRANCH_REFS = new Set(['refs/heads/main', 'refs/heads/master']);

/**
 * Constant-time verification of GitHub's X-Hub-Signature-256 HMAC SHA-256 header.
 */
export function verifyGitHubSignature(rawBodyBuffer, signatureHeader, secret) {
  if (!secret || typeof secret !== 'string') return false;
  if (!signatureHeader || typeof signatureHeader !== 'string') return false;
  const trimmedSig = signatureHeader.trim();
  if (!trimmedSig.startsWith('sha256=')) return false;

  const expected =
    'sha256=' + createHmac('sha256', secret).update(rawBodyBuffer).digest('hex');

  const sigBuf = Buffer.from(trimmedSig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;

  return timingSafeEqual(sigBuf, expBuf);
}

/**
 * Parse GitHub webhook payload supporting application/json and x-www-form-urlencoded.
 */
export function parsePushPayload(rawBodyBuffer, contentType = '') {
  const rawText = rawBodyBuffer.toString('utf8');
  if (!rawText.trim()) return {};

  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(rawText);
    const encodedPayload = params.get('payload');
    if (!encodedPayload) {
      const err = new Error('Missing form payload field in webhook request.');
      err.statusCode = 400;
      throw err;
    }
    try {
      return JSON.parse(encodedPayload);
    } catch {
      const err = new Error('Malformed JSON inside form payload.');
      err.statusCode = 400;
      throw err;
    }
  }

  try {
    return JSON.parse(rawText);
  } catch {
    const err = new Error('Malformed JSON webhook body.');
    err.statusCode = 400;
    throw err;
  }
}

/**
 * Append trigger audit line and launch detached deploy/auto-deploy.sh process.
 */
export function triggerAutoDeploy({
  branch,
  commitSha = '',
  pusher = 'unknown',
  deliveryId = '',
  dryRun = process.env.DEPLOY_WEBHOOK_DRY_RUN === '1' ||
    process.env.DEPLOY_WEBHOOK_DRY_RUN === 'true',
}) {
  const deployDir = resolve(ROOT_DIR, 'deploy');
  const scriptPath = resolve(deployDir, 'auto-deploy.sh');
  const logPath = resolve(deployDir, 'deploy.log');

  if (!existsSync(deployDir)) {
    mkdirSync(deployDir, { recursive: true });
  }

  const ts = new Date().toISOString();
  const modeLabel = dryRun
    ? 'dry-run'
    : process.platform === 'win32'
      ? 'win32-noop'
      : 'spawned';

  const auditLine = `[${ts}] [WEBHOOK] Triggered deploy branch=${branch} commit=${commitSha || 'unknown'} pusher=${pusher} delivery=${deliveryId || 'n/a'} mode=${modeLabel}\n`;
  appendFileSync(logPath, auditLine, 'utf8');

  if (dryRun || process.platform === 'win32') {
    return { spawned: false, mode: modeLabel, scriptPath, logPath };
  }

  if (!existsSync(scriptPath)) {
    const err = new Error(`Auto-deploy script not found at ${scriptPath}`);
    err.statusCode = 500;
    throw err;
  }

  const child = spawn('bash', [scriptPath, branch], {
    cwd: ROOT_DIR,
    detached: true,
    stdio: 'ignore',
    env: {
      ...process.env,
      DEPLOY_BRANCH: branch,
      DEPLOY_COMMIT: commitSha || '',
      DEPLOY_DELIVERY_ID: deliveryId || '',
    },
  });
  child.unref();

  return {
    spawned: true,
    pid: child.pid ?? null,
    mode: 'spawned',
    scriptPath,
    logPath,
  };
}

/**
 * HTTP handler for POST /api/deploy-webhook.
 */
export async function handleDeployWebhook(req, res, { readRawBody, sendJson, cfg }) {
  const rawBody = await readRawBody(req, 5 * 1024 * 1024);

  if (!cfg.githubWebhookSecret) {
    return sendJson(res, 503, {
      error: 'GITHUB_WEBHOOK_SECRET is not configured on the server.',
    });
  }

  const signatureHeader = req.headers['x-hub-signature-256'];
  const isValid = verifyGitHubSignature(
    rawBody,
    Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader,
    cfg.githubWebhookSecret
  );
  if (!isValid) {
    return sendJson(res, 401, {
      error: 'Invalid or missing X-Hub-Signature-256 signature.',
    });
  }

  const eventHeader = req.headers['x-github-event'];
  const event = String(Array.isArray(eventHeader) ? eventHeader[0] : eventHeader || '')
    .trim()
    .toLowerCase();

  if (event === 'ping') {
    return sendJson(res, 200, {
      ok: true,
      event: 'ping',
      message: 'GitHub webhook signature verified.',
    });
  }

  if (event !== 'push') {
    return sendJson(res, 200, {
      ok: true,
      ignored: true,
      reason: 'Only push events trigger deployment.',
      event: event || 'unknown',
    });
  }

  const payload = parsePushPayload(rawBody, req.headers['content-type']);
  if (payload?.deleted === true) {
    return sendJson(res, 200, {
      ok: true,
      ignored: true,
      reason: 'Branch deletion event ignored.',
      ref: payload?.ref || '',
    });
  }

  const ref = String(payload?.ref || '');
  if (!ALLOWED_BRANCH_REFS.has(ref)) {
    return sendJson(res, 200, {
      ok: true,
      ignored: true,
      reason: 'Branch is not main or master.',
      ref,
    });
  }

  const branch = ref.replace('refs/heads/', '');
  const commitSha = String(payload?.after || '').slice(0, 12);
  const pusher = String(
    payload?.pusher?.name || payload?.sender?.login || 'github-webhook'
  );
  const deliveryHeader = req.headers['x-github-delivery'];
  const deliveryId = String(
    Array.isArray(deliveryHeader) ? deliveryHeader[0] : deliveryHeader || ''
  );

  const result = triggerAutoDeploy({
    branch,
    commitSha,
    pusher,
    deliveryId,
  });

  return sendJson(res, 202, {
    accepted: true,
    event: 'push',
    branch,
    commit: commitSha,
    deliveryId,
    mode: result.mode,
    message: 'Auto-deploy queued in background.',
  });
}
