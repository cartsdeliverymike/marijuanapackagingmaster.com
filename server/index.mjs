import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, normalize, resolve } from 'node:path';
import {
  hasAnyPermission,
  hasPermission,
  issueLocalToken,
  verifyAdminRequest,
} from './auth.mjs';
import { buildInquiryEmail, sendInquiryNotification } from './emailService.mjs';
import { testProviderConnection, translateCopyToEnglish } from './aiServices.mjs';
import { getConfig, ROOT_DIR } from './env.mjs';
import { handleDeployWebhook } from './deployWebhook.mjs';
import { generateParametricSvgFromUpload } from './svgGenerator.mjs';
import { getPipelineStatus } from './videoPipeline.mjs';
import {
  getMaskedSystemSettings,
  getResolvedRuntimeSecrets,
  saveSystemSettings,
} from './systemSecrets.mjs';
import {
  authenticateAdminUser,
  createAdminUser,
  createInquiryRecord,
  deleteAdminUser,
  deleteBlogPost,
  deleteCadTemplate,
  deleteInquiryRecord,
  deleteProduct,
  emptyTrash,
  findMediaReferences,
  getBlogPostBySlug,
  getSiteSettings,
  listAdminUsers,
  listAuditLogs,
  listBlogPosts,
  listCadTemplates,
  listInquiries,
  listMediaFiles,
  listProducts,
  listTrashItems,
  permanentlyDeleteTrashItem,
  recordAuditLog,
  resetAdminUserPassword,
  restoreTrashItem,
  saveSiteSettings,
  saveUploadedMedia,
  softDeleteMedia,
  updateAdminUser,
  updateInquiryRecord,
  upsertBlogPost,
  upsertCadTemplate,
  upsertProduct,
} from './store.mjs';

const DIST_DIR = resolve(ROOT_DIR, 'dist');
const PUBLIC_DIR = resolve(ROOT_DIR, 'public');
const UPLOADS_DIR = resolve(ROOT_DIR, 'public/uploads');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.pdf': 'application/pdf',
  '.ai': 'application/postscript',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type,Authorization,X-File-Name,X-Hub-Signature-256,X-GitHub-Event,X-GitHub-Delivery',
  });
  res.end(body);
}

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function readRawBody(req, maxBytes = 105 * 1024 * 1024) {
  return new Promise((resolvePromise, rejectPromise) => {
    const declaredLen = Number(req.headers['content-length'] || 0);
    if (declaredLen > maxBytes) {
      // Drain incoming stream cleanly instead of req.destroy() so client receives HTTP 413 JSON
      req.resume();
      const limitMb = Math.round(maxBytes / (1024 * 1024));
      rejectPromise(
        createHttpError(413, `Payload too large (${Math.round(declaredLen / (1024 * 1024))} MB). Max allowed is ${limitMb} MB.`)
      );
      return;
    }

    const chunks = [];
    let total = 0;
    let exceeded = false;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        exceeded = true;
        chunks.length = 0;
        return;
      }
      if (!exceeded) {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      if (exceeded) {
        const limitMb = Math.round(maxBytes / (1024 * 1024));
        rejectPromise(createHttpError(413, `Payload exceeds ${limitMb} MB server upload limit.`));
        return;
      }
      resolvePromise(Buffer.concat(chunks));
    });
    req.on('error', rejectPromise);
  });
}

async function readJsonBody(req) {
  const raw = await readRawBody(req, 2 * 1024 * 1024);
  if (!raw.length) return {};
  return JSON.parse(raw.toString('utf8'));
}

function serveFileWithRange(req, res, filePath) {
  const st = statSync(filePath);
  const ext = extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const total = st.size;
  const rangeHeader = req.headers.range;
  const isHead = (req.method || 'GET').toUpperCase() === 'HEAD';
  const isImmutableOptimized =
    filePath.includes('/uploads/optimized/') || filePath.includes('\\uploads\\optimized\\');
  const commonHeaders = {
    'Accept-Ranges': 'bytes',
    'Content-Type': contentType,
    ...(isImmutableOptimized ? { 'Cache-Control': 'public, max-age=31536000, immutable' } : {}),
  };

  if (rangeHeader && (ext === '.mp4' || ext === '.webm' || ext === '.mov')) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
    if (match) {
      let start;
      let end;
      if (!match[1] && match[2]) {
        // Suffix byte range: bytes=-N
        const suffixLen = parseInt(match[2], 10);
        start = Math.max(0, total - suffixLen);
        end = total - 1;
      } else {
        start = match[1] ? parseInt(match[1], 10) : 0;
        end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
      }

      if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < total) {
        res.writeHead(206, {
          ...commonHeaders,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Content-Length': end - start + 1,
        });
        if (isHead) {
          res.end();
          return;
        }
        createReadStream(filePath, { start, end }).pipe(res);
        return;
      }

      res.writeHead(416, {
        ...commonHeaders,
        'Content-Range': `bytes */${total}`,
      });
      res.end();
      return;
    }
  }

  res.writeHead(200, {
    ...commonHeaders,
    'Content-Length': total,
  });
  if (isHead) {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
}

function safeResolveUnder(baseDir, relPath) {
  const cleaned = normalize(relPath).replace(/^([\\/]+|\.\.[\\/]+)/g, '');
  const full = resolve(baseDir, cleaned);
  if (!full.startsWith(baseDir)) return null;
  return full;
}

function generateInquiryCode() {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `INQ-${year}-${num}`;
}

async function canPreviewDrafts(req, url) {
  if (url.searchParams.get('preview') !== 'draft') return false;
  const authCtx = await verifyAdminRequest(req);
  return Boolean(authCtx);
}

export function createAppServer() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();
    const cfg = getConfig();

    try {
      // CORS preflight
      if (method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-File-Name',
        });
        res.end();
        return;
      }

      // ==================== GITHUB AUTO-DEPLOY WEBHOOK ====================
      if (pathname === '/api/deploy-webhook' && method === 'POST') {
        return handleDeployWebhook(req, res, { readRawBody, sendJson, cfg });
      }

      // ==================== HEALTH ====================
      if (pathname === '/api/health' && method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          storageMode: cfg.storageMode,
          emailMode: cfg.emailMode,
          authMode: cfg.authMode,
          notifyEmail: cfg.inquiryNotifyEmail,
          timestamp: new Date().toISOString(),
        });
      }

      // ==================== PUBLIC CATALOG, BLOG, SETTINGS & CAD ====================
      if (pathname === '/api/site-settings' && method === 'GET') {
        const allowDrafts = await canPreviewDrafts(req, url);
        const settings = await getSiteSettings();
        const filteredSettings = allowDrafts
          ? settings
          : {
              ...settings,
              faqs: (settings.faqs || []).filter((f) => f.status !== 'draft'),
            };
        return sendJson(res, 200, { settings: filteredSettings, previewMode: allowDrafts });
      }

      if (pathname === '/api/cad-templates' && method === 'GET') {
        const allowDrafts = await canPreviewDrafts(req, url);
        const templates = await listCadTemplates(allowDrafts);
        return sendJson(res, 200, { templates, previewMode: allowDrafts });
      }

      if (pathname === '/api/products' && method === 'GET') {
        const allowDrafts = await canPreviewDrafts(req, url);
        const products = await listProducts(allowDrafts);
        return sendJson(res, 200, { products, previewMode: allowDrafts });
      }

      if (pathname === '/api/blog' && method === 'GET') {
        const allowDrafts = await canPreviewDrafts(req, url);
        const posts = await listBlogPosts(allowDrafts);
        return sendJson(res, 200, { posts, previewMode: allowDrafts });
      }

      if (pathname.startsWith('/api/blog/') && method === 'GET') {
        const allowDrafts = await canPreviewDrafts(req, url);
        const slug = decodeURIComponent(pathname.slice('/api/blog/'.length));
        const post = await getBlogPostBySlug(slug, allowDrafts);
        if (!post) return sendJson(res, 404, { error: 'Article not found' });
        return sendJson(res, 200, { post, previewMode: allowDrafts });
      }

      // ==================== PUBLIC BUYER 3D ARTWORK UPLOAD ====================
      if (pathname === '/api/public/inquiry-artwork' && method === 'POST') {
        const rawFilename = String(
          url.searchParams.get('filename') || req.headers['x-file-name'] || 'artwork.png'
        ).trim();
        const lowerName = rawFilename.toLowerCase();
        const reqMime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        const isAllowedExt = /\.(png|jpg|jpeg|webp|svg|pdf|ai)$/i.test(lowerName);
        const isAllowedMime =
          !reqMime ||
          reqMime === 'application/octet-stream' ||
          reqMime === 'application/pdf' ||
          reqMime === 'application/postscript' ||
          reqMime === 'application/illustrator' ||
          reqMime === 'image/svg+xml' ||
          ((lowerName.endsWith('.svg') || lowerName.endsWith('.ai')) &&
            (reqMime === 'text/xml' || reqMime === 'application/xml' || reqMime === 'text/plain')) ||
          /^image\/(png|jpeg|jpg|webp)/.test(reqMime);

        if (!isAllowedExt || !isAllowedMime) {
          return sendJson(res, 400, {
            error: 'Only PNG, JPG, WEBP, SVG, PDF, or AI files are allowed (max 25 MB for PDF/AI, 8 MB for images).',
          });
        }

        const buffer = await readRawBody(req, 25 * 1024 * 1024);
        if (!buffer.length) {
          return sendJson(res, 400, { error: 'Empty artwork payload.' });
        }

        const resolvedMime = lowerName.endsWith('.pdf')
          ? 'application/pdf'
          : lowerName.endsWith('.ai')
          ? 'application/postscript'
          : lowerName.endsWith('.svg')
          ? 'image/svg+xml'
          : lowerName.endsWith('.png')
          ? 'image/png'
          : lowerName.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg';
        const safeName = rawFilename.replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'artwork.png';
        const asset = await saveUploadedMedia(buffer, resolvedMime, `buyer-3d-${safeName}`);
        return sendJson(res, 201, {
          url: asset.url,
          fileName: rawFilename,
          sizeBytes: asset.sizeBytes,
        });
      }

      // ==================== PUBLIC INQUIRY SUBMISSION ====================
      if (pathname === '/api/inquiries' && method === 'POST') {
        const body = await readJsonBody(req);
        const rawEmail = String(body.email || '').trim();
        const rawPhone = String(body.phone || '').trim();
        const hasValidEmail = rawEmail.includes('@');
        const hasValidPhone = rawPhone.replace(/[^\d]/g, '').length >= 6;
        if (!hasValidEmail && !hasValidPhone) {
          return sendJson(res, 400, {
            error: 'Valid work email or WhatsApp number is required.',
          });
        }
        const email = hasValidEmail
          ? rawEmail
          : `whatsapp-${rawPhone.replace(/[^\d]/g, '')}@lead.whatsapp`;
        const contactName =
          String(body.contactName || '').trim() ||
          (String(body.source || '').startsWith('parametric_dieline')
            ? 'CAD Dieline Buyer'
            : 'Packaging Buyer');

        const now = new Date().toISOString();
        const draftInquiry = {
          id: randomUUID(),
          inquiryCode: generateInquiryCode(),
          source: String(body.source || 'conversion_drawer'),
          status: 'new',
          persona: body.persona === 'distributor' ? 'distributor' : 'brand',
          structureId: String(body.structureId || 'folding-carton'),
          sku: String(body.sku || 'MPM-RT-F01'),
          productName: String(body.productName || 'Custom Packaging Structure'),
          dimensionsLabel: String(body.dimensionsLabel || 'Custom Dimensions'),
          dimensionsJson: body.dimensionsJson || {},
          boardStock: String(body.boardStock || '400gsm-sbs'),
          barrierType: String(body.barrierType || 'aqueous-pfas-free'),
          quantity: Math.max(100, Number(body.quantity || 10000)),
          estimatedUnitPrice: Number(body.estimatedUnitPrice || 0),
          toolingFee: Number(body.toolingFee || 0),
          tierLabel: String(body.tierLabel || ''),
          includeDielineBundle: body.includeDielineBundle !== false,
          includeSampleKit: Boolean(body.includeSampleKit),
          ndaExecuted: Boolean(body.ndaExecuted),
          roiSnapshot: body.roiSnapshot || null,
          contactName,
          companyName: String(body.companyName || '').trim(),
          email,
          phone: String(body.phone || '').trim(),
          shippingCity: String(body.shippingCity || '').trim(),
          notes: String(body.notes || '').trim(),
          artworkImageUrl: String(body.artworkImageUrl || '').trim(),
          artworkFileName: String(body.artworkFileName || '').trim(),
          mockupSnapshotUrl: String(body.mockupSnapshotUrl || '').trim(),
          mockup3dSpec:
            body.mockup3dSpec && typeof body.mockup3dSpec === 'object' ? body.mockup3dSpec : null,
          adminNotes: '',
          createdAt: now,
          updatedAt: now,
        };

        const emailDispatch = await sendInquiryNotification(draftInquiry);
        draftInquiry.emailStatus = emailDispatch.status;
        draftInquiry.emailProviderId = emailDispatch.providerId;
        draftInquiry.emailError = emailDispatch.error;
        draftInquiry.emailPreviewHtml =
          emailDispatch.previewHtml || buildInquiryEmail(draftInquiry).html;

        const saved = await createInquiryRecord(draftInquiry);
        return sendJson(res, 201, {
          inquiry: saved,
          emailDispatch: {
            status: saved.emailStatus,
            providerId: saved.emailProviderId,
            error: saved.emailError,
            recipient: emailDispatch.recipient,
          },
        });
      }

      // ==================== AUTH ROUTES ====================
      if (pathname === '/api/auth/config' && method === 'GET') {
        const runtimeSecrets = await getResolvedRuntimeSecrets();
        return sendJson(res, 200, {
          authMode: cfg.authMode,
          storageMode: cfg.storageMode,
          emailMode: runtimeSecrets.emailMode,
          notifyEmail: runtimeSecrets.inquiryNotifyEmail,
          aiVisionProvider: runtimeSecrets.aiVisionProvider,
          defaultLocalEmail: cfg.isDefaultLocalCreds ? cfg.adminEmail : undefined,
        });
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        if (cfg.authMode === 'supabase') {
          return sendJson(res, 400, {
            error: 'Supabase Auth is active; authenticate directly with Supabase client.',
          });
        }
        const body = await readJsonBody(req);
        const identifier = body.email || body.username || '';
        const user = await authenticateAdminUser(identifier, body.password);
        if (!user) {
          return sendJson(res, 401, { error: 'Invalid admin email/username or password.' });
        }
        await recordAuditLog({
          actor: user,
          action: 'auth.login',
          target: user.email ? `@${user.username} (${user.email})` : `@${user.username}`,
        });
        const token = issueLocalToken(user);
        return sendJson(res, 200, {
          token,
          user,
          authMode: 'local',
        });
      }

      if (pathname === '/api/auth/me' && method === 'GET') {
        const authCtx = await verifyAdminRequest(req);
        if (!authCtx) return sendJson(res, 401, { error: 'Unauthorized' });
        const runtimeSecrets = await getResolvedRuntimeSecrets();
        return sendJson(res, 200, {
          user: authCtx.user,
          authMode: authCtx.authMode,
          storageMode: cfg.storageMode,
          emailMode: runtimeSecrets.emailMode,
          notifyEmail: runtimeSecrets.inquiryNotifyEmail,
        });
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        return sendJson(res, 200, { ok: true });
      }

      // ==================== ADMIN PROTECTED ROUTES ====================
      if (pathname.startsWith('/api/admin/')) {
        const authCtx = await verifyAdminRequest(req);
        if (!authCtx) {
          return sendJson(res, 401, { error: 'Admin authentication required.' });
        }
        const actor = authCtx.user;
        const forbidden = (permLabel) =>
          sendJson(res, 403, {
            error: `Permission denied: your account lacks "${permLabel}" access.`,
          });

        if (pathname === '/api/admin/overview' && method === 'GET') {
          const [inquiries, products, posts, media, cadTemplates, settings, trashItems] =
            await Promise.all([
              hasPermission(actor, 'inquiries') ? listInquiries() : Promise.resolve([]),
              hasPermission(actor, 'products') ? listProducts(true) : Promise.resolve([]),
              hasPermission(actor, 'site_settings') ? listBlogPosts(true) : Promise.resolve([]),
              hasAnyPermission(actor, ['media', 'products', 'site_settings', 'cad_templates'])
                ? listMediaFiles()
                : Promise.resolve([]),
              hasAnyPermission(actor, ['cad_templates', 'products'])
                ? listCadTemplates(true)
                : Promise.resolve([]),
              hasPermission(actor, 'site_settings') ? getSiteSettings() : Promise.resolve(null),
              hasAnyPermission(actor, ['trash_purge', 'media', 'products', 'cad_templates'])
                ? listTrashItems()
                : Promise.resolve([]),
            ]);
          const runtimeSecrets = await getResolvedRuntimeSecrets();
          return sendJson(res, 200, {
            storageMode: cfg.storageMode,
            emailMode: runtimeSecrets.emailMode,
            authMode: cfg.authMode,
            notifyEmail: runtimeSecrets.inquiryNotifyEmail,
            counts: {
              totalInquiries: inquiries.length,
              newInquiries: inquiries.filter((i) => i.status === 'new').length,
              sampleKitRequests: inquiries.filter((i) => i.includeSampleKit).length,
              totalProducts: products.length,
              publishedPosts: posts.filter((p) => p.status === 'published').length,
              draftPosts: posts.filter((p) => p.status === 'draft').length,
              mediaAssets: media.length,
              cadTemplates: cadTemplates.length,
              faqCount: settings ? settings.faqs.length : 0,
              factoryStations: settings ? settings.factoryTour.length : 0,
              trashCount: trashItems.length,
            },
          });
        }

        // Admin Users & Permissions + Audit Logs (Super Admin ONLY)
        if (pathname === '/api/admin/users' && method === 'GET') {
          if (actor.role !== 'super_admin') return forbidden('super_admin');
          const users = await listAdminUsers();
          return sendJson(res, 200, { users });
        }
        if (pathname === '/api/admin/users' && method === 'POST') {
          if (actor.role !== 'super_admin') return forbidden('super_admin');
          const body = await readJsonBody(req);
          const created = await createAdminUser(body);
          await recordAuditLog({
            actor,
            action: 'user.create',
            target: `${created.name} (@${created.username}${created.email ? `, ${created.email}` : ''}, role=${created.role})`,
          });
          return sendJson(res, 201, { user: created });
        }
        if (
          pathname.startsWith('/api/admin/users/') &&
          pathname.endsWith('/reset-password') &&
          method === 'POST'
        ) {
          if (actor.role !== 'super_admin') return forbidden('super_admin');
          const id = decodeURIComponent(
            pathname.slice('/api/admin/users/'.length, -'/reset-password'.length)
          );
          const body = await readJsonBody(req);
          const result = await resetAdminUserPassword(id, body.password);
          await recordAuditLog({ actor, action: 'user.reset_password', target: id });
          return sendJson(res, 200, result);
        }
        if (pathname.startsWith('/api/admin/users/') && method === 'PUT') {
          if (actor.role !== 'super_admin') return forbidden('super_admin');
          const id = decodeURIComponent(pathname.slice('/api/admin/users/'.length));
          const body = await readJsonBody(req);
          const updated = await updateAdminUser(id, body);
          await recordAuditLog({
            actor,
            action: 'user.update',
            target: `${updated.name} (role=${updated.role}, active=${updated.isActive})`,
          });
          return sendJson(res, 200, { user: updated });
        }
        if (pathname.startsWith('/api/admin/users/') && method === 'DELETE') {
          if (actor.role !== 'super_admin') return forbidden('super_admin');
          const id = decodeURIComponent(pathname.slice('/api/admin/users/'.length));
          const result = await deleteAdminUser(id, actor.id);
          await recordAuditLog({ actor, action: 'user.delete', target: id });
          return sendJson(res, 200, result);
        }
        if (pathname === '/api/admin/audit-logs' && method === 'GET') {
          if (actor.role !== 'super_admin') return forbidden('super_admin');
          const logs = await listAuditLogs();
          return sendJson(res, 200, { logs });
        }

        // System & AI API Settings (Super Admin ONLY)
        if (pathname === '/api/admin/system-settings' && method === 'GET') {
          if (actor.role !== 'super_admin') return forbidden('super_admin');
          const settings = await getMaskedSystemSettings();
          return sendJson(res, 200, { settings });
        }
        if (pathname === '/api/admin/system-settings' && method === 'PUT') {
          if (actor.role !== 'super_admin') return forbidden('super_admin');
          const body = await readJsonBody(req);
          const settings = await saveSystemSettings(body, actor);
          await recordAuditLog({
            actor,
            action: 'system_settings.update',
            target: `AI=${settings.aiVisionProvider || 'none'}, Email=${settings.emailMode}`,
          });
          return sendJson(res, 200, { settings });
        }
        if (pathname === '/api/admin/system-settings/test' && method === 'POST') {
          if (actor.role !== 'super_admin') return forbidden('super_admin');
          const body = await readJsonBody(req);
          const result = await testProviderConnection({
            provider: body.provider,
            apiKeyOverride: body.apiKey,
            modelOverride: body.model,
          });
          await recordAuditLog({
            actor,
            action: 'system_settings.test',
            target: `${body.provider || 'unknown'} -> ${result.ok ? 'OK' : result.errorCode || 'FAIL'}`,
          });
          return sendJson(res, 200, { result });
        }

        // AI One-Click Copy Translation (Chinese -> English)
        if (pathname === '/api/admin/translate' && method === 'POST') {
          if (!hasAnyPermission(actor, ['products', 'site_settings', 'cad_templates'])) {
            return forbidden('products');
          }
          const body = await readJsonBody(req);
          const translated = await translateCopyToEnglish({
            text: body.text,
            fieldLabel: body.fieldLabel,
          });
          return sendJson(res, 200, translated);
        }

        // Admin Site Settings
        if (pathname === '/api/admin/site-settings' && method === 'GET') {
          if (!hasPermission(actor, 'site_settings')) return forbidden('site_settings');
          const settings = await getSiteSettings();
          return sendJson(res, 200, { settings });
        }
        if (pathname === '/api/admin/site-settings' && method === 'PUT') {
          if (!hasPermission(actor, 'site_settings')) return forbidden('site_settings');
          const body = await readJsonBody(req);
          const settings = await saveSiteSettings(body);
          await recordAuditLog({ actor, action: 'site_settings.update', target: 'hero/gallery/faq' });
          return sendJson(res, 200, { settings });
        }

        // Admin CAD Dieline Templates
        if (pathname === '/api/admin/cad-templates' && method === 'GET') {
          if (!hasAnyPermission(actor, ['cad_templates', 'products'])) {
            return forbidden('cad_templates');
          }
          const templates = await listCadTemplates(true);
          return sendJson(res, 200, { templates });
        }
        if (pathname === '/api/admin/cad-templates' && method === 'POST') {
          if (!hasPermission(actor, 'cad_templates')) return forbidden('cad_templates');
          const body = await readJsonBody(req);
          const createStatus =
            body.status === 'published' || (body.status === undefined && body.isActive === true)
              ? 'published'
              : 'draft';
          const template = await upsertCadTemplate({
            ...body,
            status: createStatus,
            isActive: createStatus === 'published',
          });
          await recordAuditLog({
            actor,
            action: 'cad_template.create',
            target: `${template.code} ${template.nameEn}`,
          });
          return sendJson(res, 201, { template });
        }
        if (pathname.startsWith('/api/admin/cad-templates/') && method === 'PUT') {
          if (!hasPermission(actor, 'cad_templates')) return forbidden('cad_templates');
          const id = decodeURIComponent(pathname.slice('/api/admin/cad-templates/'.length));
          const body = await readJsonBody(req);
          const template = await upsertCadTemplate({ ...body, id });
          await recordAuditLog({
            actor,
            action: 'cad_template.update',
            target: `${template.code} ${template.nameEn}`,
          });
          return sendJson(res, 200, { template });
        }
        if (pathname.startsWith('/api/admin/cad-templates/') && method === 'DELETE') {
          if (!hasPermission(actor, 'cad_templates')) return forbidden('cad_templates');
          const id = decodeURIComponent(pathname.slice('/api/admin/cad-templates/'.length));
          const result = await deleteCadTemplate(id);
          await recordAuditLog({ actor, action: 'cad_template.trash', target: id });
          return sendJson(res, 200, result);
        }
        if (pathname === '/api/admin/generate-svg' && method === 'POST') {
          if (!hasPermission(actor, 'cad_templates')) return forbidden('cad_templates');
          const reqType = String(req.headers['content-type'] || '').toLowerCase();
          let buffer = Buffer.alloc(0);
          let filename = String(
            url.searchParams.get('filename') || req.headers['x-file-name'] || 'dieline'
          );
          let fileContentType = reqType;
          let templateName = String(url.searchParams.get('templateName') || '');
          let length = Number(url.searchParams.get('length') || 80);
          let width = Number(url.searchParams.get('width') || 45);
          let height = Number(url.searchParams.get('height') || 120);

          if (reqType.includes('application/json')) {
            const body = await readJsonBody(req);
            filename = String(body.filename || filename);
            fileContentType = String(body.contentType || '');
            templateName = String(body.templateName || templateName);
            length = Number(body.length || length);
            width = Number(body.width || width);
            height = Number(body.height || height);
            if (typeof body.svgText === 'string' && body.svgText.trim()) {
              buffer = Buffer.from(body.svgText, 'utf8');
            } else if (typeof body.base64 === 'string' && body.base64.trim()) {
              buffer = Buffer.from(body.base64.replace(/^data:[^;]+;base64,/, ''), 'base64');
            }
          } else {
            buffer = await readRawBody(req, 25 * 1024 * 1024);
          }

          const result = await generateParametricSvgFromUpload({
            buffer,
            filename,
            contentType: fileContentType,
            templateName,
            length,
            width,
            height,
          });
          await recordAuditLog({
            actor,
            action: 'cad_template.generate_svg',
            target: `${filename} (${result.engine})`,
          });
          return sendJson(res, 200, result);
        }

        // Admin Inquiries
        if (pathname === '/api/admin/inquiries' && method === 'GET') {
          if (!hasPermission(actor, 'inquiries')) return forbidden('inquiries');
          const inquiries = await listInquiries();
          return sendJson(res, 200, { inquiries });
        }
        if (pathname.startsWith('/api/admin/inquiries/') && method === 'PATCH') {
          if (!hasPermission(actor, 'inquiries')) return forbidden('inquiries');
          const id = decodeURIComponent(pathname.slice('/api/admin/inquiries/'.length));
          const body = await readJsonBody(req);
          const updated = await updateInquiryRecord(id, body, actor);
          if (!updated) return sendJson(res, 404, { error: 'Inquiry not found' });
          await recordAuditLog({
            actor,
            action: 'inquiry.update',
            target: `${updated.inquiryCode} (${updated.status})`,
          });
          return sendJson(res, 200, { inquiry: updated });
        }
        if (pathname.startsWith('/api/admin/inquiries/') && method === 'DELETE') {
          if (!hasPermission(actor, 'inquiries')) return forbidden('inquiries');
          const id = decodeURIComponent(pathname.slice('/api/admin/inquiries/'.length));
          const result = await deleteInquiryRecord(id);
          await recordAuditLog({ actor, action: 'inquiry.delete', target: id });
          return sendJson(res, 200, result);
        }

        // Admin Products
        if (pathname === '/api/admin/products' && method === 'GET') {
          if (!hasPermission(actor, 'products')) return forbidden('products');
          const products = await listProducts(true);
          return sendJson(res, 200, { products });
        }
        if (pathname === '/api/admin/products' && method === 'POST') {
          if (!hasPermission(actor, 'products')) return forbidden('products');
          const body = await readJsonBody(req);
          const createStatus =
            body.status === 'published' || (body.status === undefined && body.isActive === true)
              ? 'published'
              : 'draft';
          const product = await upsertProduct({
            ...body,
            status: createStatus,
            isActive: createStatus === 'published',
          });
          await recordAuditLog({
            actor,
            action: 'product.create',
            target: `${product.sku} ${product.name}`,
          });
          return sendJson(res, 201, { product });
        }
        if (pathname.startsWith('/api/admin/products/') && method === 'PUT') {
          if (!hasPermission(actor, 'products')) return forbidden('products');
          const id = decodeURIComponent(pathname.slice('/api/admin/products/'.length));
          const body = await readJsonBody(req);
          const product = await upsertProduct({ ...body, id });
          await recordAuditLog({
            actor,
            action: 'product.update',
            target: `${product.sku} ${product.name}`,
          });
          return sendJson(res, 200, { product });
        }
        if (pathname.startsWith('/api/admin/products/') && method === 'DELETE') {
          if (!hasPermission(actor, 'products')) return forbidden('products');
          const id = decodeURIComponent(pathname.slice('/api/admin/products/'.length));
          const result = await deleteProduct(id);
          await recordAuditLog({ actor, action: 'product.trash', target: id });
          return sendJson(res, 200, result);
        }

        // Admin Blog (tied to site_settings / content operations)
        if (pathname === '/api/admin/blog' && method === 'GET') {
          if (!hasPermission(actor, 'site_settings')) return forbidden('site_settings');
          const posts = await listBlogPosts(true);
          return sendJson(res, 200, { posts });
        }
        if (pathname === '/api/admin/blog' && method === 'POST') {
          if (!hasPermission(actor, 'site_settings')) return forbidden('site_settings');
          const body = await readJsonBody(req);
          const createStatus = body.status === 'published' ? 'published' : 'draft';
          const post = await upsertBlogPost({ ...body, status: createStatus });
          await recordAuditLog({ actor, action: 'blog.create', target: post.title });
          return sendJson(res, 201, { post });
        }
        if (pathname.startsWith('/api/admin/blog/') && method === 'PUT') {
          if (!hasPermission(actor, 'site_settings')) return forbidden('site_settings');
          const id = decodeURIComponent(pathname.slice('/api/admin/blog/'.length));
          const body = await readJsonBody(req);
          const post = await upsertBlogPost({ ...body, id });
          await recordAuditLog({ actor, action: 'blog.update', target: post.title });
          return sendJson(res, 200, { post });
        }
        if (pathname.startsWith('/api/admin/blog/') && method === 'DELETE') {
          if (!hasPermission(actor, 'site_settings')) return forbidden('site_settings');
          const id = decodeURIComponent(pathname.slice('/api/admin/blog/'.length));
          const result = await deleteBlogPost(id);
          await recordAuditLog({ actor, action: 'blog.delete', target: id });
          return sendJson(res, 200, result);
        }

        // Admin Media, Reference Scanner & Binary Upload
        if (pathname === '/api/admin/media' && method === 'GET') {
          if (!hasAnyPermission(actor, ['media', 'products', 'site_settings', 'cad_templates'])) {
            return forbidden('media');
          }
          const assets = await listMediaFiles();
          return sendJson(res, 200, { assets });
        }
        if (pathname === '/api/admin/media/references' && method === 'GET') {
          if (!hasPermission(actor, 'media')) return forbidden('media');
          const assetUrl = url.searchParams.get('url') || '';
          const references = await findMediaReferences(assetUrl);
          return sendJson(res, 200, { url: assetUrl, references });
        }
        if (pathname === '/api/admin/media/trash' && method === 'POST') {
          if (!hasPermission(actor, 'media')) return forbidden('media');
          const body = await readJsonBody(req);
          const targetUrl = String(body.url || '').trim();
          if (!targetUrl) {
            return sendJson(res, 400, { error: 'Media url is required.' });
          }
          const item = await softDeleteMedia(targetUrl);
          await recordAuditLog({ actor, action: 'media.trash', target: targetUrl });
          return sendJson(res, 200, { trashed: true, item });
        }

        // Admin Unified Trash / Recycle Bin
        if (pathname === '/api/admin/trash' && method === 'GET') {
          if (!hasAnyPermission(actor, ['trash_purge', 'media', 'products', 'cad_templates'])) {
            return forbidden('trash');
          }
          const allItems = await listTrashItems();
          const items = hasPermission(actor, 'trash_purge')
            ? allItems
            : allItems.filter((item) => {
                if (item.entityType === 'media') return hasPermission(actor, 'media');
                if (item.entityType === 'product') return hasPermission(actor, 'products');
                if (item.entityType === 'cad_template') {
                  return hasPermission(actor, 'cad_templates');
                }
                return false;
              });
          return sendJson(res, 200, { items });
        }
        if (pathname === '/api/admin/trash' && method === 'DELETE') {
          if (!hasPermission(actor, 'trash_purge')) return forbidden('trash_purge');
          const result = await emptyTrash();
          await recordAuditLog({
            actor,
            action: 'trash.empty',
            target: `${result.count} items`,
          });
          return sendJson(res, 200, result);
        }
        if (pathname.startsWith('/api/admin/trash/') && pathname.endsWith('/restore') && method === 'POST') {
          const rawSegment = pathname.slice('/api/admin/trash/'.length, -'/restore'.length);
          const id = decodeURIComponent(rawSegment);
          const allItems = await listTrashItems();
          const targetItem = allItems.find((i) => i.id === id);
          if (!targetItem) return sendJson(res, 404, { error: 'Trash item not found.' });
          const permForType =
            targetItem.entityType === 'media'
              ? 'media'
              : targetItem.entityType === 'product'
              ? 'products'
              : 'cad_templates';
          if (!hasPermission(actor, 'trash_purge') && !hasPermission(actor, permForType)) {
            return forbidden(permForType);
          }
          const result = await restoreTrashItem(id);
          await recordAuditLog({
            actor,
            action: `trash.restore.${targetItem.entityType}`,
            target: targetItem.titleEn || targetItem.entityId,
          });
          return sendJson(res, 200, result);
        }
        if (pathname.startsWith('/api/admin/trash/') && method === 'DELETE') {
          if (!hasPermission(actor, 'trash_purge')) return forbidden('trash_purge');
          const id = decodeURIComponent(pathname.slice('/api/admin/trash/'.length));
          const result = await permanentlyDeleteTrashItem(id);
          await recordAuditLog({ actor, action: 'trash.purge', target: id });
          return sendJson(res, 200, result);
        }
        if (pathname === '/api/admin/video-pipeline/status' && method === 'GET') {
          if (!hasAnyPermission(actor, ['media', 'products', 'site_settings'])) {
            return forbidden('media');
          }
          const status = await getPipelineStatus();
          return sendJson(res, 200, status);
        }
        if (pathname === '/api/admin/upload' && method === 'POST') {
          if (!hasAnyPermission(actor, ['media', 'products', 'site_settings', 'cad_templates'])) {
            return forbidden('media');
          }
          const filename =
            url.searchParams.get('filename') || req.headers['x-file-name'] || 'upload';
          const buffer = await readRawBody(req, 105 * 1024 * 1024);
          if (!buffer.length) {
            return sendJson(res, 400, { error: 'Empty upload payload.' });
          }
          const asset = await saveUploadedMedia(buffer, req.headers['content-type'], filename);
          await recordAuditLog({ actor, action: 'media.upload', target: asset.url });
          return sendJson(res, 201, { asset });
        }

        return sendJson(res, 404, { error: 'Admin endpoint not found' });
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'API route not found' });
      }

      // ==================== STATIC / UPLOADS / SPA ====================
      if (pathname.startsWith('/uploads/')) {
        const rel = pathname.slice('/uploads/'.length);
        const filePath = safeResolveUnder(UPLOADS_DIR, rel);
        if (filePath && existsSync(filePath) && statSync(filePath).isFile()) {
          return serveFileWithRange(req, res, filePath);
        }
        res.writeHead(404);
        res.end('Upload not found');
        return;
      }

      if (method === 'GET' || method === 'HEAD') {
        const rel = pathname === '/' ? 'index.html' : pathname.slice(1);
        const distCandidate = safeResolveUnder(DIST_DIR, rel);
        if (distCandidate && existsSync(distCandidate) && statSync(distCandidate).isFile()) {
          return serveFileWithRange(req, res, distCandidate);
        }

        const publicCandidate = safeResolveUnder(PUBLIC_DIR, rel);
        if (
          publicCandidate &&
          existsSync(publicCandidate) &&
          statSync(publicCandidate).isFile()
        ) {
          return serveFileWithRange(req, res, publicCandidate);
        }

        // SPA fallback for /, /admin, /blog/:slug
        const distIndex = resolve(DIST_DIR, 'index.html');
        if (existsSync(distIndex)) {
          return serveFileWithRange(req, res, distIndex);
        }
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found. Run `npm run build` first if serving production dist/.');
    } catch (err) {
      const statusCode =
        typeof err === 'object' && err !== null && 'statusCode' in err && Number(err.statusCode)
          ? Number(err.statusCode)
          : 500;
      const message = err instanceof Error ? err.message : 'Internal server error';
      const code =
        typeof err === 'object' && err !== null && 'code' in err && err.code
          ? String(err.code)
          : undefined;
      sendJson(res, statusCode, code ? { error: message, code } : { error: message });
    }
  });
  server.requestTimeout = 300_000;
  server.headersTimeout = 66_000;
  server.keepAliveTimeout = 65_000;
  return server;
}

// Start server when executed directly
const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(ROOT_DIR, 'server/index.mjs');
if (isMain) {
  const cfg = getConfig();
  const server = createAppServer();
  server.listen(cfg.port, '127.0.0.1', () => {
    console.log(
      `[MPM API] Listening on http://127.0.0.1:${cfg.port} (storage=${cfg.storageMode}, email=${cfg.emailMode}, auth=${cfg.authMode})`
    );
  });
}
