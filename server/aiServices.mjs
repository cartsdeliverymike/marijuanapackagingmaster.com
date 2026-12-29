import { getResolvedRuntimeSecrets } from './systemSecrets.mjs';

const TEST_TIMEOUT_MS = 12_000;

function resolveCandidateKey({ provider, apiKeyOverride, resolved }) {
  const override = String(apiKeyOverride ?? '').trim();
  if (override && !override.includes('•')) {
    return { key: override, source: 'input' };
  }
  if (provider === 'gemini') {
    return { key: resolved.geminiApiKey, source: resolved.geminiSource };
  }
  if (provider === 'openai') {
    return { key: resolved.openaiApiKey, source: resolved.openaiSource };
  }
  return { key: resolved.resendApiKey, source: resolved.resendSource };
}

function classifyNetworkError(err, providerName) {
  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err);
  const causeCode =
    typeof err === 'object' &&
    err !== null &&
    'cause' in err &&
    err.cause &&
    typeof err.cause === 'object' &&
    'code' in err.cause
      ? String(err.cause.code)
      : '';

  if (name === 'AbortError' || /timeout/i.test(msg)) {
    return {
      errorCode: 'NETWORK_TIMEOUT',
      messageZh: `连接 ${providerName} 超时（>12秒），请检查服务器网络出站代理或防火墙设置。`,
      messageEn: `Connection to ${providerName} timed out (>12s). Check server outbound network or proxy settings.`,
    };
  }
  if (
    /ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|fetch failed/i.test(`${causeCode} ${msg}`)
  ) {
    return {
      errorCode: 'NETWORK_RESTRICTED',
      messageZh: `网络受限或无法解析 ${providerName} 接口地址（${causeCode || msg}）。`,
      messageEn: `Network restricted or unable to reach ${providerName} endpoint (${causeCode || msg}).`,
    };
  }
  return {
    errorCode: 'REQUEST_FAILED',
    messageZh: `请求 ${providerName} 失败：${msg}`,
    messageEn: `Request to ${providerName} failed: ${msg}`,
  };
}

function classifyHttpFailure({ status, detail, providerName }) {
  const lower = String(detail || '').toLowerCase();

  if (status === 401 || (status === 403 && !lower.includes('quota')) || /api key not valid|invalid.*key|incorrect api key|unauthorized/i.test(lower)) {
    return {
      errorCode: 'INVALID_API_KEY',
      messageZh: `密钥无效或未授权（HTTP ${status}）：${detail || '请检查 API Key 是否复制完整。'}`,
      messageEn: `Invalid or unauthorized API key (HTTP ${status}): ${detail || 'Please verify the key.'}`,
    };
  }
  if (status === 402 || status === 429 || /insufficient_quota|exceeded.*quota|billing|balance|credit|resource_exhausted/i.test(lower)) {
    return {
      errorCode: 'INSUFFICIENT_QUOTA',
      messageZh: `配额/余额不足或触发限流（HTTP ${status}）：${detail || '请检查账户账单与额度。'}`,
      messageEn: `Insufficient quota/balance or rate limited (HTTP ${status}): ${detail || 'Check account billing.'}`,
    };
  }
  if (status === 404 || /model.*not found|does not exist/i.test(lower)) {
    return {
      errorCode: 'INVALID_MODEL',
      messageZh: `指定模型不存在或无权访问（HTTP ${status}）：${detail || '请检查模型名称。'}`,
      messageEn: `Model not found or inaccessible (HTTP ${status}): ${detail || 'Verify model ID.'}`,
    };
  }
  return {
    errorCode: `HTTP_${status}`,
    messageZh: `${providerName} 返回错误（HTTP ${status}）：${detail || '接口拒绝请求。'}`,
    messageEn: `${providerName} returned HTTP ${status}: ${detail || 'Request rejected.'}`,
  };
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function testProviderConnection({
  provider,
  apiKeyOverride = '',
  modelOverride = '',
}) {
  if (!['gemini', 'openai', 'resend'].includes(provider)) {
    const err = new Error('Provider must be gemini, openai, or resend.');
    err.statusCode = 400;
    throw err;
  }

  const resolved = await getResolvedRuntimeSecrets();
  const { key, source } = resolveCandidateKey({ provider, apiKeyOverride, resolved });
  const providerLabel =
    provider === 'gemini'
      ? 'Google Gemini'
      : provider === 'openai'
      ? 'OpenAI'
      : 'Resend Email';

  if (!key) {
    return {
      ok: false,
      provider,
      source: 'none',
      latencyMs: 0,
      errorCode: 'MISSING_KEY',
      messageZh: `尚未填写 ${providerLabel} API Key，且 .env.local / 环境变量中也未配置该密钥。`,
      messageEn: `No ${providerLabel} API key provided in Settings or .env.local fallback.`,
    };
  }

  const startedAt = Date.now();
  try {
    let res;
    let payload = {};

    if (provider === 'gemini') {
      const model =
        String(modelOverride || '').trim() || resolved.geminiVisionModel || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(key)}`;
      res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
          generationConfig: { maxOutputTokens: 8, temperature: 0 },
        }),
      });
      payload = await res.json().catch(() => ({}));
      const latencyMs = Date.now() - startedAt;
      if (res.ok) {
        return {
          ok: true,
          provider,
          source,
          latencyMs,
          messageZh: `连接成功 · ${model} 响应正常（${latencyMs} ms）`,
          messageEn: `Connected · ${model} responded normally (${latencyMs} ms)`,
        };
      }
      const detail = payload?.error?.message || res.statusText;
      return {
        ok: false,
        provider,
        source,
        latencyMs,
        ...classifyHttpFailure({ status: res.status, detail, providerName: providerLabel }),
      };
    }

    if (provider === 'openai') {
      const model = String(modelOverride || '').trim() || resolved.openaiVisionModel || 'gpt-4o-mini';
      res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          max_tokens: 5,
          temperature: 0,
          messages: [{ role: 'user', content: 'Reply OK' }],
        }),
      });
      payload = await res.json().catch(() => ({}));
      const latencyMs = Date.now() - startedAt;
      if (res.ok) {
        return {
          ok: true,
          provider,
          source,
          latencyMs,
          messageZh: `连接成功 · ${model} 鉴权与额度正常（${latencyMs} ms）`,
          messageEn: `Connected · ${model} auth & quota verified (${latencyMs} ms)`,
        };
      }
      const detail = payload?.error?.message || res.statusText;
      return {
        ok: false,
        provider,
        source,
        latencyMs,
        ...classifyHttpFailure({ status: res.status, detail, providerName: providerLabel }),
      };
    }

    // Resend domains check
    res = await fetchWithTimeout('https://api.resend.com/domains', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${key}`,
      },
    });
    payload = await res.json().catch(() => ({}));
    const latencyMs = Date.now() - startedAt;
    if (res.ok) {
      const domainCount = Array.isArray(payload?.data) ? payload.data.length : 0;
      return {
        ok: true,
        provider,
        source,
        latencyMs,
        messageZh: `连接成功 · Resend 鉴权通过（已验证/配置 ${domainCount} 个发信域名，${latencyMs} ms）`,
        messageEn: `Connected · Resend verified (${domainCount} domain(s) configured, ${latencyMs} ms)`,
      };
    }
    const detail = payload?.message || payload?.error?.message || res.statusText;
    return {
      ok: false,
      provider,
      source,
      latencyMs,
      ...classifyHttpFailure({ status: res.status, detail, providerName: providerLabel }),
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    return {
      ok: false,
      provider,
      source,
      latencyMs,
      ...classifyNetworkError(err, providerLabel),
    };
  }
}

export async function translateCopyToEnglish({ text, fieldLabel = 'packaging copy' }) {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    const err = new Error('Text to translate cannot be empty.');
    err.statusCode = 400;
    throw err;
  }

  const secrets = await getResolvedRuntimeSecrets();
  if (!secrets.geminiApiKey && !secrets.openaiApiKey) {
    const err = new Error(
      'AI API key is not configured in System & API Settings or .env.local (GEMINI_API_KEY / OPENAI_API_KEY).'
    );
    err.statusCode = 422;
    err.code = 'MISSING_AI_API_KEY';
    throw err;
  }

  const prompt = `Translate the following Chinese cannabis/luxury B2B packaging ${fieldLabel} into concise, idiomatic US/EU B2B English marketing/engineering copy. Preserve dimensions, GSM, ASTM/CFR standards, and technical accuracy. Return ONLY the English text without quotes or commentary:\n\n${cleanText}`;

  if (secrets.geminiApiKey) {
    const model = secrets.geminiVisionModel || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(secrets.geminiApiKey)}`;
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(payload?.error?.message || `Gemini HTTP ${res.status}`);
      err.statusCode = 502;
      throw err;
    }
    const translatedText = (payload?.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || '')
      .join('')
      .trim();
    return {
      translatedText,
      provider: 'gemini',
      source: secrets.geminiSource,
    };
  }

  const model = secrets.openaiVisionModel || 'gpt-4o-mini';
  const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secrets.openaiApiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(payload?.error?.message || `OpenAI HTTP ${res.status}`);
    err.statusCode = 502;
    throw err;
  }
  return {
    translatedText: String(payload?.choices?.[0]?.message?.content || '').trim(),
    provider: 'openai',
    source: secrets.openaiSource,
  };
}
