import { StructureSpec } from '../data/structures';
import {
  AdminOverview,
  AdminPermission,
  AdminRole,
  AdminUser,
  AuditLogEntry,
  AuthConfigResponse,
  BlogPost,
  CadDielineTemplate,
  ConnectionTestResult,
  CreateInquiryPayload,
  InquiryRecord,
  InquiryStatus,
  MaskedSystemSettings,
  MediaAsset,
  MediaReference,
  ROLE_PERMISSION_PRESETS,
  SiteSettings,
  TrashItem,
  VideoPipelineStatus,
} from '../types/cms';
import { supabaseClient } from './supabaseClient';

const LOCAL_TOKEN_KEY = 'mpm_admin_token';

export async function getActiveAccessToken(): Promise<string | null> {
  if (supabaseClient) {
    const { data } = await supabaseClient.auth.getSession();
    if (data.session?.access_token) return data.session.access_token;
  }
  try {
    return window.localStorage.getItem(LOCAL_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setLocalAdminToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(LOCAL_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(LOCAL_TOKEN_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = false
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (requireAuth) {
    const token = await getActiveAccessToken();
    if (!token) throw new Error('Not authenticated.');
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text };
  }
  if (!res.ok) {
    const msg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: string }).error)
        : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

async function requestPublicJson<T>(path: string, previewDraft = false): Promise<T> {
  if (!previewDraft) {
    return requestJson<T>(path);
  }
  const sep = path.includes('?') ? '&' : '?';
  const token = await getActiveAccessToken().catch(() => null);
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return requestJson<T>(`${path}${sep}preview=draft`, { headers }, false);
}

// ==================== PUBLIC API ====================
export async function fetchPublicProducts(previewDraft = false): Promise<StructureSpec[]> {
  const res = await requestPublicJson<{ products: StructureSpec[] }>('/api/products', previewDraft);
  return res.products;
}

export async function fetchPublicBlogPosts(previewDraft = false): Promise<BlogPost[]> {
  const res = await requestPublicJson<{ posts: BlogPost[] }>('/api/blog', previewDraft);
  return res.posts;
}

export async function fetchPublicBlogBySlug(
  slug: string,
  previewDraft = false
): Promise<BlogPost> {
  const res = await requestPublicJson<{ post: BlogPost }>(
    `/api/blog/${encodeURIComponent(slug)}`,
    previewDraft
  );
  return res.post;
}

export async function submitInquiry(payload: CreateInquiryPayload): Promise<{
  inquiry: InquiryRecord;
  emailDispatch: {
    status: 'sent' | 'simulated_local' | 'failed';
    providerId: string | null;
    error: string | null;
    recipient: string;
  };
}> {
  return requestJson('/api/inquiries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function uploadPublicInquiryArtwork(
  fileOrBlob: Blob,
  filename: string,
  onProgress?: (percent: number) => void
): Promise<{ url: string; fileName: string; sizeBytes: number }> {
  const mime =
    fileOrBlob.type && fileOrBlob.type !== 'application/octet-stream'
      ? fileOrBlob.type
      : /\.pdf$/i.test(filename)
      ? 'application/pdf'
      : /\.ai$/i.test(filename)
      ? 'application/postscript'
      : /\.svg$/i.test(filename)
      ? 'image/svg+xml'
      : /\.png$/i.test(filename)
      ? 'image/png'
      : /\.webp$/i.test(filename)
      ? 'image/webp'
      : 'image/jpeg';

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/public/inquiry-artwork?filename=${encodeURIComponent(filename)}`);
    xhr.setRequestHeader('Content-Type', mime);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading artwork file.'));
    };

    xhr.onload = () => {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(xhr.responseText || '{}') as Record<string, unknown>;
      } catch {
        // non-JSON response
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed as { url: string; fileName: string; sizeBytes: number });
      } else {
        const msg =
          typeof parsed.error === 'string' && parsed.error
            ? parsed.error
            : `HTTP ${xhr.status}: Failed to upload artwork image.`;
        reject(new Error(msg));
      }
    };

    xhr.send(fileOrBlob);
  });
}

// ==================== AUTH API ====================
export async function fetchAuthConfig(): Promise<AuthConfigResponse> {
  return requestJson<AuthConfigResponse>('/api/auth/config');
}

export async function loginAdmin(email: string, password: string): Promise<{
  user: AdminUser;
  authMode: 'supabase' | 'local';
}> {
  if (supabaseClient) {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.session) {
      throw new Error(error?.message || 'Supabase login failed');
    }
    const now = new Date().toISOString();
    return {
      user: {
        id: data.user.id,
        name: (data.user.email || email).split('@')[0],
        username: (data.user.email || email).split('@')[0],
        email: data.user.email || email,
        role: 'super_admin',
        permissions: [...ROLE_PERMISSION_PRESETS.super_admin],
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      authMode: 'supabase',
    };
  }

  const res = await requestJson<{
    token: string;
    user: AdminUser;
    authMode: 'local';
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, username: email, password }),
  });
  setLocalAdminToken(res.token);
  return { user: res.user, authMode: res.authMode };
}

export async function verifyAdminSession(): Promise<{
  user: AdminUser;
  authMode: 'supabase' | 'local';
  storageMode: 'supabase' | 'local';
  emailMode: 'resend' | 'simulated';
  notifyEmail: string;
} | null> {
  try {
    const token = await getActiveAccessToken();
    if (!token) return null;
    return await requestJson('/api/auth/me', {}, true);
  } catch {
    return null;
  }
}

export async function logoutAdmin(): Promise<void> {
  if (supabaseClient) {
    await supabaseClient.auth.signOut().catch(() => {});
  }
  setLocalAdminToken(null);
  await requestJson('/api/auth/logout', { method: 'POST' }).catch(() => {});
}

// ==================== ADMIN API ====================
export async function fetchAdminOverview(): Promise<AdminOverview> {
  return requestJson<AdminOverview>('/api/admin/overview', {}, true);
}

export async function fetchAdminInquiries(): Promise<InquiryRecord[]> {
  const res = await requestJson<{ inquiries: InquiryRecord[] }>(
    '/api/admin/inquiries',
    {},
    true
  );
  return res.inquiries;
}

export async function updateAdminInquiry(
  id: string,
  patch: { status?: InquiryStatus; adminNotes?: string }
): Promise<InquiryRecord> {
  const res = await requestJson<{ inquiry: InquiryRecord }>(
    `/api/admin/inquiries/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    },
    true
  );
  return res.inquiry;
}

export async function deleteAdminInquiry(id: string): Promise<void> {
  await requestJson(`/api/admin/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function fetchAdminProducts(): Promise<StructureSpec[]> {
  const res = await requestJson<{ products: StructureSpec[] }>('/api/admin/products', {}, true);
  return res.products;
}

export async function saveAdminProduct(product: Partial<StructureSpec>): Promise<StructureSpec> {
  const method = product.id ? 'PUT' : 'POST';
  const path = product.id
    ? `/api/admin/products/${encodeURIComponent(product.id)}`
    : '/api/admin/products';
  const res = await requestJson<{ product: StructureSpec }>(
    path,
    {
      method,
      body: JSON.stringify(product),
    },
    true
  );
  return res.product;
}

export async function deleteAdminProduct(id: string): Promise<void> {
  await requestJson(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function fetchAdminBlogPosts(): Promise<BlogPost[]> {
  const res = await requestJson<{ posts: BlogPost[] }>('/api/admin/blog', {}, true);
  return res.posts;
}

export async function saveAdminBlogPost(post: Partial<BlogPost>): Promise<BlogPost> {
  const method = post.id ? 'PUT' : 'POST';
  const path = post.id
    ? `/api/admin/blog/${encodeURIComponent(post.id)}`
    : '/api/admin/blog';
  const res = await requestJson<{ post: BlogPost }>(
    path,
    {
      method,
      body: JSON.stringify(post),
    },
    true
  );
  return res.post;
}

export async function deleteAdminBlogPost(id: string): Promise<void> {
  await requestJson(`/api/admin/blog/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function fetchAdminMedia(): Promise<MediaAsset[]> {
  const res = await requestJson<{ assets: MediaAsset[] }>('/api/admin/media', {}, true);
  return res.assets;
}

export async function fetchAdminVideoPipelineStatus(): Promise<VideoPipelineStatus> {
  return requestJson<VideoPipelineStatus>('/api/admin/video-pipeline/status', {}, true);
}

export async function fetchPublicSiteSettings(previewDraft = false): Promise<SiteSettings> {
  const res = await requestPublicJson<{ settings: SiteSettings }>(
    '/api/site-settings',
    previewDraft
  );
  return res.settings;
}

export async function fetchPublicCadTemplates(
  previewDraft = false
): Promise<CadDielineTemplate[]> {
  const res = await requestPublicJson<{ templates: CadDielineTemplate[] }>(
    '/api/cad-templates',
    previewDraft
  );
  return res.templates;
}

export async function fetchAdminSiteSettings(): Promise<SiteSettings> {
  const res = await requestJson<{ settings: SiteSettings }>('/api/admin/site-settings', {}, true);
  return res.settings;
}

export async function saveAdminSiteSettings(
  settings: Partial<SiteSettings>
): Promise<SiteSettings> {
  const res = await requestJson<{ settings: SiteSettings }>(
    '/api/admin/site-settings',
    {
      method: 'PUT',
      body: JSON.stringify(settings),
    },
    true
  );
  return res.settings;
}

export async function fetchAdminCadTemplates(): Promise<CadDielineTemplate[]> {
  const res = await requestJson<{ templates: CadDielineTemplate[] }>(
    '/api/admin/cad-templates',
    {},
    true
  );
  return res.templates;
}

export async function saveAdminCadTemplate(
  template: Partial<CadDielineTemplate>
): Promise<CadDielineTemplate> {
  const method = template.id ? 'PUT' : 'POST';
  const path = template.id
    ? `/api/admin/cad-templates/${encodeURIComponent(template.id)}`
    : '/api/admin/cad-templates';
  const res = await requestJson<{ template: CadDielineTemplate }>(
    path,
    {
      method,
      body: JSON.stringify(template),
    },
    true
  );
  return res.template;
}

export async function deleteAdminCadTemplate(id: string): Promise<void> {
  await requestJson(
    `/api/admin/cad-templates/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true
  );
}

export async function fetchMediaReferences(url: string): Promise<MediaReference[]> {
  const res = await requestJson<{ references: MediaReference[] }>(
    `/api/admin/media/references?url=${encodeURIComponent(url)}`,
    {},
    true
  );
  return res.references;
}

export async function softDeleteAdminMedia(url: string): Promise<TrashItem> {
  const res = await requestJson<{ item: TrashItem }>(
    '/api/admin/media/trash',
    {
      method: 'POST',
      body: JSON.stringify({ url }),
    },
    true
  );
  return res.item;
}

export async function fetchAdminTrash(): Promise<TrashItem[]> {
  const res = await requestJson<{ items: TrashItem[] }>('/api/admin/trash', {}, true);
  return res.items;
}

export async function restoreAdminTrashItem(trashId: string): Promise<void> {
  await requestJson(
    `/api/admin/trash/${encodeURIComponent(trashId)}/restore`,
    { method: 'POST' },
    true
  );
}

export async function permanentDeleteAdminTrashItem(
  trashId: string
): Promise<{ deleted: boolean; physicallyRemoved?: boolean }> {
  return requestJson<{ deleted: boolean; physicallyRemoved?: boolean }>(
    `/api/admin/trash/${encodeURIComponent(trashId)}`,
    { method: 'DELETE' },
    true
  );
}

export async function emptyAdminTrash(): Promise<{ emptied: boolean; count: number }> {
  return requestJson<{ emptied: boolean; count: number }>(
    '/api/admin/trash',
    { method: 'DELETE' },
    true
  );
}

// ==================== MULTI-USER RBAC & AUDIT LOGS ====================
export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const res = await requestJson<{ users: AdminUser[] }>('/api/admin/users', {}, true);
  return res.users;
}

export async function createAdminUserApi(payload: {
  name: string;
  username: string;
  email: string;
  password: string;
  role: AdminRole;
  permissions: AdminPermission[];
  isActive: boolean;
}): Promise<AdminUser> {
  const res = await requestJson<{ user: AdminUser }>(
    '/api/admin/users',
    { method: 'POST', body: JSON.stringify(payload) },
    true
  );
  return res.user;
}

export async function updateAdminUserApi(
  id: string,
  payload: Partial<{
    name: string;
    username: string;
    email: string;
    role: AdminRole;
    permissions: AdminPermission[];
    isActive: boolean;
  }>
): Promise<AdminUser> {
  const res = await requestJson<{ user: AdminUser }>(
    `/api/admin/users/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    true
  );
  return res.user;
}

export async function resetAdminUserPasswordApi(id: string, password: string): Promise<void> {
  await requestJson(
    `/api/admin/users/${encodeURIComponent(id)}/reset-password`,
    { method: 'POST', body: JSON.stringify({ password }) },
    true
  );
}

export async function deleteAdminUserApi(id: string): Promise<void> {
  await requestJson(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function fetchAdminAuditLogs(): Promise<AuditLogEntry[]> {
  const res = await requestJson<{ logs: AuditLogEntry[] }>('/api/admin/audit-logs', {}, true);
  return res.logs;
}

export const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024;
export const MAX_CAD_FILE_UPLOAD_BYTES = 25 * 1024 * 1024;

const EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.dxf': 'application/dxf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.pdf': 'application/pdf',
  '.ai': 'application/postscript',
};

function inferUploadMime(file: File): string {
  const raw = (file.type || '').trim().toLowerCase();
  if (raw && raw !== 'application/octet-stream') return raw;
  const dot = file.name.lastIndexOf('.');
  if (dot >= 0) {
    const ext = file.name.slice(dot).toLowerCase();
    if (EXT_TO_MIME[ext]) return EXT_TO_MIME[ext];
  }
  return raw || 'application/octet-stream';
}

export async function uploadAdminMedia(
  file: File,
  onProgress?: (percent: number) => void
): Promise<MediaAsset> {
  const token = await getActiveAccessToken();
  if (!token) throw new Error('Not authenticated. Please sign in to /admin first.');

  const mime = inferUploadMime(file);
  const isVideo =
    mime.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
  const isDocument =
    mime === 'application/pdf' ||
    mime === 'application/postscript' ||
    mime === 'application/illustrator' ||
    /\.(pdf|ai)$/i.test(file.name);
  const limitBytes = isVideo
    ? MAX_VIDEO_UPLOAD_BYTES
    : isDocument
    ? MAX_CAD_FILE_UPLOAD_BYTES
    : MAX_IMAGE_UPLOAD_BYTES;
  const limitMb = isVideo ? 100 : isDocument ? 25 : 8;

  if (file.size > limitBytes) {
    const actualMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `File "${file.name}" (${actualMb} MB) exceeds the ${limitMb} MB ${
        isVideo ? 'video' : isDocument ? 'CAD file' : 'image'
      } upload limit.`
    );
  }

  const endpoint = `/api/admin/upload?filename=${encodeURIComponent(file.name)}`;

  return new Promise<MediaAsset>((resolvePromise, rejectPromise) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.timeout = 180_000;
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', mime);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        onProgress?.(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
      }
    };

    xhr.onload = () => {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : {};
      } catch {
        parsed = {};
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed.asset) {
        onProgress?.(100);
        resolvePromise(parsed.asset as MediaAsset);
        return;
      }

      const serverMsg =
        typeof parsed.error === 'string' && parsed.error
          ? parsed.error
          : xhr.statusText || 'Unexpected server response';
      rejectPromise(new Error(`HTTP ${xhr.status}: ${serverMsg}`));
    };

    xhr.ontimeout = () => {
      rejectPromise(
        new Error(
          `Upload timed out after 180s for "${file.name}" — check network speed or try a smaller MP4/WebM.`
        )
      );
    };

    xhr.onerror = () => {
      rejectPromise(
        new Error(
          `Network connection failed (HTTP 0) while uploading to ${endpoint}. Ensure the backend API server is running and reachable without proxy/CORS reset.`
        )
      );
    };

    xhr.send(file);
  });
}

export interface GenerateSvgResponse {
  svg: string;
  engine: 'svg_standardizer' | 'dxf_parser' | 'gemini_vision' | 'openai_vision';
  summary: string;
  stats: {
    cutLines: number;
    creaseLines: number;
  };
}

export async function generateCadSvgFromFile(
  file: File,
  meta?: {
    templateName?: string;
    length?: number;
    width?: number;
    height?: number;
  }
): Promise<GenerateSvgResponse> {
  const token = await getActiveAccessToken();
  if (!token) throw new Error('Not authenticated. Please sign in to /admin first.');

  if (file.size > MAX_CAD_FILE_UPLOAD_BYTES) {
    const actualMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`File "${file.name}" (${actualMb} MB) exceeds the 25 MB CAD conversion limit.`);
  }

  const mime = inferUploadMime(file);
  const qs = new URLSearchParams({
    filename: file.name,
    templateName: meta?.templateName || '',
    length: String(meta?.length || 80),
    width: String(meta?.width || 45),
    height: String(meta?.height || 120),
  });

  const res = await fetch(`/api/admin/generate-svg?${qs.toString()}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': mime,
    },
    body: file,
  });

  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg =
      typeof payload.error === 'string' && payload.error
        ? payload.error
        : `HTTP ${res.status}: Failed to generate parametric SVG.`;
    throw new Error(msg);
  }
  return payload as unknown as GenerateSvgResponse;
}

// ==================== SYSTEM & AI API SETTINGS (SUPER ADMIN) ====================
export async function fetchAdminSystemSettings(): Promise<MaskedSystemSettings> {
  const res = await requestJson<{ settings: MaskedSystemSettings }>(
    '/api/admin/system-settings',
    {},
    true
  );
  return res.settings;
}

export async function saveAdminSystemSettings(payload: {
  geminiApiKey?: string;
  clearGeminiKey?: boolean;
  geminiVisionModel?: string;
  openaiApiKey?: string;
  clearOpenaiKey?: boolean;
  openaiVisionModel?: string;
  resendApiKey?: string;
  clearResendKey?: boolean;
  resendFromEmail?: string;
  inquiryNotifyEmail?: string;
}): Promise<MaskedSystemSettings> {
  const res = await requestJson<{ settings: MaskedSystemSettings }>(
    '/api/admin/system-settings',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true
  );
  return res.settings;
}

export async function testAdminSystemConnection(payload: {
  provider: 'gemini' | 'openai' | 'resend';
  apiKey?: string;
  model?: string;
}): Promise<ConnectionTestResult> {
  const res = await requestJson<{ result: ConnectionTestResult }>(
    '/api/admin/system-settings/test',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true
  );
  return res.result;
}

export async function translateAdminCopyToEnglish(
  text: string,
  fieldLabel?: string
): Promise<{ translatedText: string; provider: string; source: string }> {
  return requestJson('/api/admin/translate', {
    method: 'POST',
    body: JSON.stringify({ text, fieldLabel }),
  }, true);
}
