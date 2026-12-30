import { randomUUID } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, extname, resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { getConfig, ROOT_DIR } from './env.mjs';
import {
  hashPassword,
  ROLE_PERMISSION_PRESETS,
  sanitizePermissions,
  verifyPassword,
} from './rbac.mjs';
import {
  createSeedInquiries,
  SEED_BLOG_POSTS,
  SEED_CAD_TEMPLATES,
  SEED_PRODUCTS,
  SEED_SITE_SETTINGS,
} from './seedData.mjs';
import {
  enqueueVideoTranscode,
  getVideoOptimizationForUrl,
  removeVideoOptimizationForFilename,
} from './videoPipeline.mjs';

const DATA_DIR = resolve(ROOT_DIR, 'data');
const DB_PATH = resolve(DATA_DIR, 'db.json');
const UPLOADS_DIR = resolve(ROOT_DIR, 'public/uploads');
const STATIC_MEDIA_DIR = resolve(ROOT_DIR, 'public/media');
const DIST_UPLOADS_DIR = resolve(ROOT_DIR, 'dist/uploads');
const DIST_STATIC_MEDIA_DIR = resolve(ROOT_DIR, 'dist/media');

let supabaseAdmin = null;
export function getSupabase() {
  const cfg = getConfig();
  if (!cfg.supabaseUrl || !cfg.supabaseServiceKey) return null;
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(cfg.supabaseUrl, cfg.supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseAdmin;
}

function buildDefaultSuperAdmin() {
  const cfg = getConfig();
  const now = '2026-11-30T00:00:00.000Z';
  return {
    id: 'user-super-admin',
    name: 'Factory Super Admin',
    username: 'admin',
    email: cfg.adminEmail.toLowerCase(),
    passwordHash: hashPassword(cfg.adminPassword),
    role: 'super_admin',
    permissions: [...ROLE_PERMISSION_PRESETS.super_admin],
    isActive: true,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

function ensureLocalDb() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(UPLOADS_DIR)) mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!existsSync(DB_PATH)) {
    const initial = {
      products: SEED_PRODUCTS,
      inquiries: createSeedInquiries(),
      blogPosts: SEED_BLOG_POSTS,
      siteSettings: SEED_SITE_SETTINGS,
      cadTemplates: SEED_CAD_TEMPLATES,
      trashItems: [],
      users: [buildDefaultSuperAdmin()],
      auditLogs: [],
      systemSecrets: {},
    };
    writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
  }
}

export function readLocalDb() {
  ensureLocalDb();
  try {
    const parsed = JSON.parse(readFileSync(DB_PATH, 'utf8'));
    const existingUsers = Array.isArray(parsed.users) && parsed.users.length > 0
      ? parsed.users
      : [buildDefaultSuperAdmin()];
    return {
      products: Array.isArray(parsed.products) ? parsed.products : SEED_PRODUCTS,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      blogPosts: Array.isArray(parsed.blogPosts) ? parsed.blogPosts : SEED_BLOG_POSTS,
      siteSettings:
        parsed.siteSettings && typeof parsed.siteSettings === 'object'
          ? parsed.siteSettings
          : SEED_SITE_SETTINGS,
      cadTemplates: Array.isArray(parsed.cadTemplates) ? parsed.cadTemplates : SEED_CAD_TEMPLATES,
      trashItems: Array.isArray(parsed.trashItems) ? parsed.trashItems : [],
      users: existingUsers,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      systemSecrets:
        parsed.systemSecrets && typeof parsed.systemSecrets === 'object'
          ? parsed.systemSecrets
          : {},
    };
  } catch {
    return {
      products: SEED_PRODUCTS,
      inquiries: createSeedInquiries(),
      blogPosts: SEED_BLOG_POSTS,
      siteSettings: SEED_SITE_SETTINGS,
      cadTemplates: SEED_CAD_TEMPLATES,
      trashItems: [],
      users: [buildDefaultSuperAdmin()],
      auditLogs: [],
      systemSecrets: {},
    };
  }
}

export function writeLocalDb(db) {
  ensureLocalDb();
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function resolvePublishStatus(rawStatus, rawIsActive, defaultWhenUnset = 'published') {
  if (rawStatus === 'draft' || rawStatus === 'published') return rawStatus;
  if (typeof rawIsActive === 'boolean') return rawIsActive ? 'published' : 'draft';
  return defaultWhenUnset;
}

// --- Supabase Row Mappers (snake_case <-> camelCase) ---
function mapProductFromDb(row) {
  const status = resolvePublishStatus(row.status, row.is_active, 'published');
  return {
    id: row.id,
    category: row.category,
    categoryLabel: row.category_label,
    cadTemplate: row.cad_template || 'folding-carton',
    sku: row.sku,
    name: row.name,
    shortName: row.short_name,
    mechanismTag: row.mechanism_tag,
    astmClass: row.astm_class,
    cfrStandard: row.cfr_standard,
    isoStandard: row.iso_standard,
    idealFor: row.ideal_for,
    summary: row.summary,
    boardSpec: row.board_spec,
    barrierSpec: row.barrier_spec,
    otrValue: row.otr_value,
    wvtrValue: row.wvtr_value,
    tolerance: row.tolerance,
    unitWeightGrams: Number(row.unit_weight_grams || 24),
    unitsPerPallet: Number(row.units_per_pallet || 20000),
    flatShipped: Boolean(row.flat_shipped),
    moq: Number(row.moq || 1000),
    leadTimeDays: row.lead_time_days,
    priceRangeUsd: Array.isArray(row.price_range_usd) ? row.price_range_usd : [0.25, 0.75],
    imageUrl: row.image_url,
    demoVideoUrl: row.demo_video_url,
    demoDurationLabel: row.demo_duration_label,
    cardHighlights: Array.isArray(row.card_highlights) ? row.card_highlights : [],
    defaultDims: row.default_dims || { widthOrDia: 42, depth: 22, height: 112 },
    dimConstraints: row.dim_constraints || {},
    hotspots: Array.isArray(row.hotspots) ? row.hotspots : [],
    sortOrder: Number(row.sort_order ?? 100),
    isActive: status === 'published',
    status,
    internalNameZh: row.internal_name_zh || '',
    internalNotesZh: row.internal_notes_zh || '',
  };
}

function mapProductToDb(p) {
  return {
    id: p.id,
    category: p.category,
    category_label: p.categoryLabel,
    cad_template: p.cadTemplate || 'folding-carton',
    sku: p.sku,
    name: p.name,
    short_name: p.shortName,
    mechanism_tag: p.mechanismTag || '',
    astm_class: p.astmClass || '',
    cfr_standard: p.cfrStandard || '',
    iso_standard: p.isoStandard || '',
    ideal_for: p.idealFor || '',
    summary: p.summary || '',
    board_spec: p.boardSpec || '',
    barrier_spec: p.barrierSpec || '',
    otr_value: p.otrValue || '',
    wvtr_value: p.wvtrValue || '',
    tolerance: p.tolerance || '±0.15 mm',
    unit_weight_grams: Number(p.unitWeightGrams || 24),
    units_per_pallet: Number(p.unitsPerPallet || 20000),
    flat_shipped: Boolean(p.flatShipped),
    moq: Number(p.moq || 1000),
    lead_time_days: p.leadTimeDays || '12–16 business days',
    price_range_usd: p.priceRangeUsd || [0.25, 0.75],
    image_url: p.imageUrl,
    demo_video_url: p.demoVideoUrl,
    demo_duration_label: p.demoDurationLabel || '10s Craft Demo',
    card_highlights: p.cardHighlights || [],
    default_dims: p.defaultDims || { widthOrDia: 42, depth: 22, height: 112 },
    dim_constraints: p.dimConstraints || {},
    hotspots: p.hotspots || [],
    sort_order: Number(p.sortOrder ?? 100),
    is_active: p.isActive !== false,
    internal_name_zh: p.internalNameZh || '',
    internal_notes_zh: p.internalNotesZh || '',
    updated_at: new Date().toISOString(),
  };
}

function mapInquiryFromDb(row) {
  return {
    id: row.id,
    inquiryCode: row.inquiry_code,
    source: row.source,
    status: row.status,
    persona: row.persona,
    structureId: row.structure_id,
    sku: row.sku,
    productName: row.product_name,
    dimensionsLabel: row.dimensions_label,
    dimensionsJson: row.dimensions_json || {},
    boardStock: row.board_stock,
    barrierType: row.barrier_type,
    quantity: Number(row.quantity || 0),
    estimatedUnitPrice: Number(row.estimated_unit_price || 0),
    toolingFee: Number(row.tooling_fee || 0),
    tierLabel: row.tier_label || '',
    includeDielineBundle: Boolean(row.include_dieline_bundle),
    includeSampleKit: Boolean(row.include_sample_kit),
    ndaExecuted: Boolean(row.nda_executed),
    roiSnapshot: row.roi_snapshot || null,
    contactName: row.contact_name,
    companyName: row.company_name || '',
    email: row.email,
    phone: row.phone || '',
    shippingCity: row.shipping_city || '',
    notes: row.notes || '',
    adminNotes: row.admin_notes || '',
    lastUpdatedBy: row.last_updated_by || '',
    followUpLog: Array.isArray(row.follow_up_log) ? row.follow_up_log : [],
    artworkImageUrl: row.artwork_image_url || '',
    artworkFileName: row.artwork_file_name || '',
    mockupSnapshotUrl: row.mockup_snapshot_url || '',
    mockup3dSpec: row.mockup_3d_spec || null,
    emailStatus: row.email_status || 'simulated_local',
    emailProviderId: row.email_provider_id || null,
    emailError: row.email_error || null,
    emailPreviewHtml: row.email_preview_html || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapInquiryToDb(inq) {
  return {
    id: inq.id,
    inquiry_code: inq.inquiryCode,
    source: inq.source || 'conversion_drawer',
    status: inq.status || 'new',
    persona: inq.persona || 'brand',
    structure_id: inq.structureId,
    sku: inq.sku,
    product_name: inq.productName,
    dimensions_label: inq.dimensionsLabel,
    dimensions_json: inq.dimensionsJson || {},
    board_stock: inq.boardStock,
    barrier_type: inq.barrierType,
    quantity: Number(inq.quantity || 10000),
    estimated_unit_price: Number(inq.estimatedUnitPrice || 0),
    tooling_fee: Number(inq.toolingFee || 0),
    tier_label: inq.tierLabel || '',
    include_dieline_bundle: Boolean(inq.includeDielineBundle),
    include_sample_kit: Boolean(inq.includeSampleKit),
    nda_executed: Boolean(inq.ndaExecuted),
    roi_snapshot: inq.roiSnapshot || null,
    contact_name: inq.contactName,
    company_name: inq.companyName || '',
    email: inq.email,
    phone: inq.phone || '',
    shipping_city: inq.shippingCity || '',
    notes: inq.notes || '',
    admin_notes: inq.adminNotes || '',
    last_updated_by: inq.lastUpdatedBy || '',
    follow_up_log: Array.isArray(inq.followUpLog) ? inq.followUpLog : [],
    artwork_image_url: inq.artworkImageUrl || '',
    artwork_file_name: inq.artworkFileName || '',
    mockup_snapshot_url: inq.mockupSnapshotUrl || '',
    mockup_3d_spec: inq.mockup3dSpec || null,
    email_status: inq.emailStatus || 'simulated_local',
    email_provider_id: inq.emailProviderId || null,
    email_error: inq.emailError || null,
    email_preview_html: inq.emailPreviewHtml || '',
    created_at: inq.createdAt,
    updated_at: inq.updatedAt,
  };
}

function mapBlogFromDb(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt || '',
    content: row.content || '',
    coverImageUrl: row.cover_image_url || '/media/factory-printing.jpg',
    category: row.category || 'Engineering & Finishes',
    tags: Array.isArray(row.tags) ? row.tags : [],
    author: row.author || 'MPM Engineering Desk',
    readTimeMinutes: Number(row.read_time_minutes || 5),
    seoTitle: row.seo_title || row.title,
    seoDescription: row.seo_description || row.excerpt || '',
    status: row.status || 'published',
    publishedAt: row.published_at || row.created_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBlogToDb(post) {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt || '',
    content: post.content || '',
    cover_image_url: post.coverImageUrl || '/media/factory-printing.jpg',
    category: post.category || 'Engineering & Finishes',
    tags: Array.isArray(post.tags) ? post.tags : [],
    author: post.author || 'MPM Engineering Desk',
    read_time_minutes: Number(post.readTimeMinutes || 5),
    seo_title: post.seoTitle || post.title,
    seo_description: post.seoDescription || post.excerpt || '',
    status: post.status || 'published',
    published_at: post.publishedAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

// Seed Supabase tables if empty on first boot
let supabaseSeedChecked = false;
async function ensureSupabaseSeeded(sb) {
  if (supabaseSeedChecked) return;
  supabaseSeedChecked = true;
  try {
    const { count: prodCount } = await sb
      .from('products')
      .select('id', { count: 'exact', head: true });
    if (prodCount === 0) {
      await sb.from('products').insert(SEED_PRODUCTS.map(mapProductToDb));
    }
    const { count: blogCount } = await sb
      .from('blog_posts')
      .select('id', { count: 'exact', head: true });
    if (blogCount === 0) {
      await sb.from('blog_posts').insert(
        SEED_BLOG_POSTS.map((p) => {
          const mapped = mapBlogToDb(p);
          delete mapped.id;
          return mapped;
        })
      );
    }
  } catch {
    // Allow normal queries even if schema hasn't been initialized yet
  }
}

function stripInternalProductFields(p) {
  const { internalNameZh: _zh, internalNotesZh: _notes, ...publicProduct } = p;
  return publicProduct;
}

// ==================== PRODUCTS ====================
export async function listProducts(includeInactive = false) {
  const sb = getSupabase();
  if (sb) {
    await ensureSupabaseSeeded(sb);
    let query = sb.from('products').select('*').order('sort_order', { ascending: true });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const mapped = (data || []).map(mapProductFromDb);
    return includeInactive ? mapped : mapped.map(stripInternalProductFields);
  }

  const db = readLocalDb();
  const seedById = new Map(SEED_PRODUCTS.map((s) => [s.id, s]));
  const list = [...db.products]
    .map((p) => {
      const seed = seedById.get(p.id);
      const status = resolvePublishStatus(p.status, p.isActive, 'published');
      const opt = getVideoOptimizationForUrl(p.demoVideoUrl);
      return {
        ...p,
        status,
        isActive: status === 'published',
        internalNameZh: p.internalNameZh ?? seed?.internalNameZh ?? '',
        internalNotesZh: p.internalNotesZh ?? seed?.internalNotesZh ?? '',
        ...(opt?.variants && Object.keys(opt.variants).length > 0
          ? { videoOptimized: opt.variants }
          : {}),
      };
    })
    .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
  if (includeInactive) return list;
  return list
    .filter((p) => p.status === 'published' && p.isActive !== false)
    .map(stripInternalProductFields);
}

export async function upsertProduct(input) {
  const cleanId =
    String(input.id || input.sku || input.shortName || `custom-${Date.now()}`)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '') || `custom-${Date.now()}`;

  const defaultDims = input.defaultDims || { widthOrDia: 50, depth: 30, height: 110 };
  const productStatus = resolvePublishStatus(
    input.status,
    input.isActive,
    input.id ? 'published' : 'draft'
  );
  const product = {
    id: cleanId,
    category: input.category === 'cr' ? 'cr' : 'retail-rigid',
    categoryLabel:
      input.category === 'cr' ? 'Certified CR Packaging' : 'Retail & Rigid Boxes',
    cadTemplate: input.cadTemplate || (input.category === 'cr' ? 'pinch-carton' : 'folding-carton'),
    sku: String(input.sku || `MPM-${cleanId.toUpperCase()}`).trim(),
    internalNameZh: String(input.internalNameZh || '').trim(),
    internalNotesZh: String(input.internalNotesZh || '').trim(),
    name: String(input.name || 'Custom Packaging Box').trim(),
    shortName: String(input.shortName || input.name || 'Custom Box').trim(),
    mechanismTag: String(input.mechanismTag || 'Custom Offset + Specialty Finishes').trim(),
    astmClass: String(input.astmClass || (input.category === 'cr' ? '16 CFR § 1700.20' : 'ECMA Standard')),
    cfrStandard: String(input.cfrStandard || 'FDA 21 CFR 176.170'),
    isoStandard: String(input.isoStandard || 'FSC Mix / EU PPWR A+'),
    idealFor: String(input.idealFor || 'Flower, vape cartridges, tinctures & edibles'),
    summary: String(input.summary || 'Custom-engineered sustainable paper packaging built to exact brand specifications.'),
    boardSpec: String(input.boardSpec || '400 GSM FSC Virgin SBS / Unbleached Hemp Board'),
    barrierSpec: String(input.barrierSpec || 'Soft-Touch Matte + Hot Foil + Spot UV'),
    otrValue: String(input.otrValue || 'Custom Spec'),
    wvtrValue: String(input.wvtrValue || 'Aqueous Coat'),
    tolerance: String(input.tolerance || '±0.15 mm'),
    unitWeightGrams: Number(input.unitWeightGrams || 24),
    unitsPerPallet: Number(input.unitsPerPallet || 24000),
    flatShipped: input.flatShipped !== false,
    moq: Number(input.moq || 1000),
    leadTimeDays: String(input.leadTimeDays || '12–16 business days'),
    priceRangeUsd:
      Array.isArray(input.priceRangeUsd) && input.priceRangeUsd.length === 2
        ? [Number(input.priceRangeUsd[0]), Number(input.priceRangeUsd[1])]
        : [0.25, 0.75],
    imageUrl: String(input.imageUrl || '/media/product-folding-carton.jpg'),
    demoVideoUrl: String(input.demoVideoUrl || '/media/demo-folding-carton.mp4'),
    demoDurationLabel: String(input.demoDurationLabel || '10s Craft Demo'),
    cardHighlights: Array.isArray(input.cardHighlights)
      ? input.cardHighlights.filter(Boolean).slice(0, 4)
      : ['Custom Tooling', 'FSC Paperboard', '1,000 MOQ'],
    defaultDims: {
      widthOrDia: Number(defaultDims.widthOrDia || 50),
      depth: Number(defaultDims.depth || 30),
      height: Number(defaultDims.height || 110),
    },
    dimConstraints: input.dimConstraints || {
      widthOrDiaLabel: 'Width / Diameter (mm)',
      widthOrDiaMin: 20,
      widthOrDiaMax: 320,
      depthLabel: 'Depth / Bore (mm)',
      depthMin: 15,
      depthMax: 240,
      heightLabel: 'Height (mm)',
      heightMin: 28,
      heightMax: 240,
    },
    hotspots:
      Array.isArray(input.hotspots) && input.hotspots.length > 0
        ? input.hotspots
        : [
            {
              id: 'custom-struct-01',
              label: 'Precision Die-Cut Fold Tolerance',
              code: 'CAD-01',
              x: 45,
              y: 35,
              summary: 'Manufactured on CNC precision dies for automated or hand fulfillment lines.',
              specValue: String(input.tolerance || '±0.15 mm'),
            },
            {
              id: 'custom-fin-02',
              label: 'Specialty Print & Board Finish',
              code: 'FIN-02',
              x: 58,
              y: 62,
              summary: String(input.barrierSpec || 'Soft-Touch Matte + Hot Foil + Spot UV'),
              specValue: 'PFAS-Free Soy Inks',
            },
          ],
    sortOrder: Number(input.sortOrder ?? 50),
    isActive: productStatus === 'published',
    status: productStatus,
  };

  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('products')
      .upsert(mapProductToDb(product), { onConflict: 'id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapProductFromDb(data);
  }

  const db = readLocalDb();
  const idx = db.products.findIndex((p) => p.id === product.id);
  if (idx >= 0) {
    db.products[idx] = { ...db.products[idx], ...product };
  } else {
    db.products.push(product);
  }
  writeLocalDb(db);
  return product;
}

export async function deleteProduct(id) {
  const sb = getSupabase();
  if (sb) {
    const { data: existing } = await sb
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (existing) {
      const prod = mapProductFromDb(existing);
      await saveTrashRecord({
        id: `trash-product-${id}-${Date.now()}`,
        entityType: 'product',
        entityId: prod.id,
        titleEn: `${prod.sku} · ${prod.name}`,
        titleZh: prod.internalNameZh
          ? `${prod.sku} · ${prod.internalNameZh}`
          : `${prod.sku} · ${prod.name}`,
        subtitle: `${prod.categoryLabel || ''} · MOQ ${prod.moq || 1000}`,
        previewUrl: prod.imageUrl || '/media/product-folding-carton.jpg',
        deletedAt: new Date().toISOString(),
        payload: prod,
      });
    }
    const { error } = await sb.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { deleted: true, trashed: true };
  }
  const db = readLocalDb();
  const target = db.products.find((p) => p.id === id);
  if (target) {
    const trashEntry = {
      id: `trash-product-${id}-${Date.now()}`,
      entityType: 'product',
      entityId: target.id,
      titleEn: `${target.sku} · ${target.name}`,
      titleZh: target.internalNameZh
        ? `${target.sku} · ${target.internalNameZh}`
        : `${target.sku} · ${target.name}`,
      subtitle: `${target.categoryLabel || ''} · MOQ ${target.moq || 1000}`,
      previewUrl: target.imageUrl || '/media/product-folding-carton.jpg',
      deletedAt: new Date().toISOString(),
      payload: target,
    };
    db.trashItems = [trashEntry, ...(db.trashItems || [])];
  }
  db.products = db.products.filter((p) => p.id !== id);
  writeLocalDb(db);
  return { deleted: true, trashed: true };
}

// ==================== INQUIRIES ====================
export async function listInquiries() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('inquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map(mapInquiryFromDb);
  }
  const db = readLocalDb();
  return [...db.inquiries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createInquiryRecord(inquiry) {
  const sb = getSupabase();
  if (sb) {
    const payload = mapInquiryToDb(inquiry);
    delete payload.id;
    const { data, error } = await sb.from('inquiries').insert(payload).select().single();
    if (error) throw new Error(error.message);
    return mapInquiryFromDb(data);
  }
  const db = readLocalDb();
  const record = { ...inquiry, id: inquiry.id || randomUUID() };
  db.inquiries.unshift(record);
  writeLocalDb(db);
  return record;
}

export async function updateInquiryRecord(id, patch, actor = null) {
  const now = new Date().toISOString();
  const actorName = actor?.name || actor?.email || '';
  const actionParts = [];
  if (patch.status !== undefined) actionParts.push(`status → ${patch.status}`);
  if (patch.adminNotes !== undefined) actionParts.push('updated follow-up notes');
  const logEntry = actorName
    ? {
        by: actorName,
        role: actor?.role || 'super_admin',
        action: actionParts.join(' · ') || 'updated inquiry',
        at: now,
      }
    : null;

  const sb = getSupabase();
  if (sb) {
    const { data: curr } = await sb.from('inquiries').select('follow_up_log').eq('id', id).maybeSingle();
    const existingLog = Array.isArray(curr?.follow_up_log) ? curr.follow_up_log : [];
    const updateFields = { updated_at: now };
    if (patch.status !== undefined) updateFields.status = patch.status;
    if (patch.adminNotes !== undefined) updateFields.admin_notes = patch.adminNotes;
    if (actorName) updateFields.last_updated_by = actorName;
    if (logEntry) updateFields.follow_up_log = [logEntry, ...existingLog].slice(0, 30);

    const { data, error } = await sb
      .from('inquiries')
      .update(updateFields)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapInquiryFromDb(data);
  }
  const db = readLocalDb();
  const idx = db.inquiries.findIndex((i) => i.id === id);
  if (idx < 0) return null;
  const existingLog = Array.isArray(db.inquiries[idx].followUpLog)
    ? db.inquiries[idx].followUpLog
    : [];
  db.inquiries[idx] = {
    ...db.inquiries[idx],
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.adminNotes !== undefined ? { adminNotes: patch.adminNotes } : {}),
    ...(actorName ? { lastUpdatedBy: actorName } : {}),
    ...(logEntry ? { followUpLog: [logEntry, ...existingLog].slice(0, 30) } : {}),
    updatedAt: now,
  };
  writeLocalDb(db);
  return db.inquiries[idx];
}

export async function deleteInquiryRecord(id) {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('inquiries').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { deleted: true };
  }
  const db = readLocalDb();
  db.inquiries = db.inquiries.filter((i) => i.id !== id);
  writeLocalDb(db);
  return { deleted: true };
}

// ==================== BLOG POSTS ====================
export async function listBlogPosts(includeDrafts = false) {
  const sb = getSupabase();
  if (sb) {
    await ensureSupabaseSeeded(sb);
    let query = sb
      .from('blog_posts')
      .select('*')
      .order('published_at', { ascending: false });
    if (!includeDrafts) query = query.eq('status', 'published');
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []).map(mapBlogFromDb);
  }

  const db = readLocalDb();
  const sorted = [...db.blogPosts].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
  return includeDrafts ? sorted : sorted.filter((b) => b.status === 'published');
}

export async function getBlogPostBySlug(slug, includeDrafts = false) {
  const posts = await listBlogPosts(includeDrafts);
  return posts.find((p) => p.slug === slug) || null;
}

export async function upsertBlogPost(input) {
  const now = new Date().toISOString();
  const rawSlug = String(input.slug || input.title || `article-${Date.now()}`)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '');

  const post = {
    id: input.id || undefined,
    slug: rawSlug || `article-${Date.now()}`,
    title: String(input.title || 'Untitled Packaging Guide').trim(),
    excerpt: String(input.excerpt || '').trim(),
    content: String(input.content || '').trim(),
    coverImageUrl: String(input.coverImageUrl || '/media/factory-printing.jpg').trim(),
    category: String(input.category || 'Engineering & Finishes').trim(),
    tags: Array.isArray(input.tags)
      ? input.tags.map((t) => String(t).trim()).filter(Boolean)
      : String(input.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
    author: String(input.author || 'MPM Engineering Desk').trim(),
    readTimeMinutes: Math.max(1, Number(input.readTimeMinutes || 5)),
    seoTitle: String(input.seoTitle || input.title || '').trim(),
    seoDescription: String(input.seoDescription || input.excerpt || '').trim(),
    status: resolvePublishStatus(input.status, undefined, input.id ? 'published' : 'draft'),
    publishedAt: input.publishedAt || now,
    createdAt: input.createdAt || now,
    updatedAt: now,
  };

  const sb = getSupabase();
  if (sb) {
    const dbRow = mapBlogToDb(post);
    if (!post.id) delete dbRow.id;
    const { data, error } = await sb
      .from('blog_posts')
      .upsert(dbRow, { onConflict: post.id ? 'id' : 'slug' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapBlogFromDb(data);
  }

  const db = readLocalDb();
  const existingIdx = db.blogPosts.findIndex(
    (b) => (post.id && b.id === post.id) || b.slug === post.slug
  );
  if (existingIdx >= 0) {
    db.blogPosts[existingIdx] = {
      ...db.blogPosts[existingIdx],
      ...post,
      id: db.blogPosts[existingIdx].id,
    };
    writeLocalDb(db);
    return db.blogPosts[existingIdx];
  }

  const created = { ...post, id: post.id || `blog-${randomUUID().slice(0, 8)}` };
  db.blogPosts.unshift(created);
  writeLocalDb(db);
  return created;
}

export async function deleteBlogPost(id) {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('blog_posts').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { deleted: true };
  }
  const db = readLocalDb();
  db.blogPosts = db.blogPosts.filter((b) => b.id !== id);
  writeLocalDb(db);
  return { deleted: true };
}

// ==================== SITE SETTINGS & CAD TEMPLATES ====================
function normalizeSiteSettings(raw = {}) {
  const heroIn = raw.hero && typeof raw.hero === 'object' ? raw.hero : {};
  const contactIn = raw.contact && typeof raw.contact === 'object' ? raw.contact : {};
  const rawOpacity = heroIn.overlayOpacity;
  const parsedOpacity =
    rawOpacity !== undefined &&
    rawOpacity !== null &&
    rawOpacity !== '' &&
    Number.isFinite(Number(rawOpacity))
      ? Math.max(0, Math.min(90, Math.round(Number(rawOpacity))))
      : SEED_SITE_SETTINGS.hero.overlayOpacity;

  return {
    id: 'default',
    hero: {
      eyebrow: String(heroIn.eyebrow ?? SEED_SITE_SETTINGS.hero.eyebrow),
      headline: String(heroIn.headline ?? SEED_SITE_SETTINGS.hero.headline),
      subheadline: String(heroIn.subheadline ?? SEED_SITE_SETTINGS.hero.subheadline),
      videoUrl: String(heroIn.videoUrl ?? SEED_SITE_SETTINGS.hero.videoUrl),
      posterUrl: String(heroIn.posterUrl ?? SEED_SITE_SETTINGS.hero.posterUrl),
      overlayOpacity: parsedOpacity,
      primaryCtaLabel: String(heroIn.primaryCtaLabel ?? SEED_SITE_SETTINGS.hero.primaryCtaLabel),
      secondaryCtaLabel: String(
        heroIn.secondaryCtaLabel ?? SEED_SITE_SETTINGS.hero.secondaryCtaLabel
      ),
      factoryBadgeLabel: String(
        heroIn.factoryBadgeLabel ?? SEED_SITE_SETTINGS.hero.factoryBadgeLabel
      ),
    },
    contact: {
      companyName: String(contactIn.companyName ?? SEED_SITE_SETTINGS.contact.companyName),
      email: String(contactIn.email ?? SEED_SITE_SETTINGS.contact.email),
      whatsappNumber: String(
        contactIn.whatsappNumber ?? SEED_SITE_SETTINGS.contact.whatsappNumber
      ),
      defaultMoq: String(contactIn.defaultMoq ?? SEED_SITE_SETTINGS.contact.defaultMoq),
      defaultLeadTimeDays: String(
        contactIn.defaultLeadTimeDays ?? SEED_SITE_SETTINGS.contact.defaultLeadTimeDays
      ),
      factoryLocation: String(
        contactIn.factoryLocation ?? SEED_SITE_SETTINGS.contact.factoryLocation
      ),
    },
    factoryTour: Array.isArray(raw.factoryTour)
      ? raw.factoryTour.map((item, idx) => ({
          id: String(item.id || `station-${idx + 1}`),
          stationCode: String(item.stationCode || `STATION 0${idx + 1}`),
          title: String(item.title || ''),
          subtitle: String(item.subtitle || ''),
          caption: String(item.caption || ''),
          metricLabel: String(item.metricLabel || ''),
          metricValue: String(item.metricValue || ''),
          mediaType: item.mediaType === 'video' ? 'video' : 'image',
          imageUrl: String(item.imageUrl || '/media/factory-printing.jpg'),
          videoUrl: String(item.videoUrl || ''),
          gridSpanClass: String(item.gridSpanClass || 'md:col-span-1 md:row-span-1'),
          specs: Array.isArray(item.specs) ? item.specs.map((s) => String(s)) : [],
        }))
      : SEED_SITE_SETTINGS.factoryTour,
    faqs: Array.isArray(raw.faqs)
      ? raw.faqs.map((faq, idx) => ({
          id: String(faq.id || `faq-${idx + 1}`),
          tag: String(faq.tag || 'GENERAL'),
          question: String(faq.question || ''),
          answer: String(faq.answer || ''),
          status: faq.status === 'draft' ? 'draft' : 'published',
        }))
      : SEED_SITE_SETTINGS.faqs.map((faq) => ({ ...faq, status: faq.status === 'draft' ? 'draft' : 'published' })),
    sectionVisibility: (() => {
      const vis = raw.sectionVisibility || raw.section_visibility || {};
      return {
        headerPersonaSwitcher: vis.headerPersonaSwitcher !== false,
        retailRigid: vis.retailRigid !== false,
        crPackaging: vis.crPackaging !== false,
        printFinishes: vis.printFinishes !== false,
        studio3D: vis.studio3D !== false,
        cadDielineLab: vis.cadDielineLab !== false,
        factoryTour: vis.factoryTour !== false,
        roiCalculator: vis.roiCalculator !== false,
        personaSection: vis.personaSection !== false,
        technicalArchive: vis.technicalArchive !== false,
        complianceMatrix: vis.complianceMatrix !== false,
        blogInsights: vis.blogInsights !== false,
        faqSection: vis.faqSection !== false,
      };
    })(),
    branding: (() => {
      const b = raw.branding && typeof raw.branding === 'object' ? raw.branding : {};
      const h = Number(b.logoHeightPx);
      const clampedH = Number.isFinite(h) && h > 0 ? Math.max(32, Math.min(80, Math.round(h))) : 40;
      return {
        logoUrl: String(b.logoUrl ?? SEED_SITE_SETTINGS.branding?.logoUrl ?? '').trim(),
        logoLightUrl: String(b.logoLightUrl ?? SEED_SITE_SETTINGS.branding?.logoLightUrl ?? '').trim(),
        faviconUrl: String(b.faviconUrl ?? SEED_SITE_SETTINGS.branding?.faviconUrl ?? '').trim(),
        logoHeightPx: clampedH,
      };
    })(),
    updatedAt: raw.updatedAt || raw.updated_at || new Date().toISOString(),
  };
}

function attachVideoVariantsToSettings(settings) {
  const heroOpt = getVideoOptimizationForUrl(settings.hero?.videoUrl);
  const heroVariants =
    heroOpt?.variants && Object.keys(heroOpt.variants).length > 0 ? heroOpt.variants : undefined;
  return {
    ...settings,
    hero: {
      ...settings.hero,
      ...(heroVariants ? { videoOptimized: heroVariants } : {}),
    },
    factoryTour: (settings.factoryTour || []).map((st) => {
      const stOpt = st.mediaType === 'video' ? getVideoOptimizationForUrl(st.videoUrl) : null;
      const stVariants =
        stOpt?.variants && Object.keys(stOpt.variants).length > 0 ? stOpt.variants : undefined;
      return stVariants ? { ...st, videoOptimized: stVariants } : st;
    }),
  };
}

export async function getSiteSettings() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('site_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();
    if (!error && data) {
      return attachVideoVariantsToSettings(
        normalizeSiteSettings({
          id: data.id,
          hero: data.hero,
          contact: data.contact,
          factoryTour: data.factory_tour,
          faqs: data.faqs,
          sectionVisibility: data.section_visibility || data.hero?.sectionVisibility,
          branding: data.branding || data.hero?.branding,
          updatedAt: data.updated_at,
        })
      );
    }
  }
  const db = readLocalDb();
  return attachVideoVariantsToSettings(
    normalizeSiteSettings(db.siteSettings || SEED_SITE_SETTINGS)
  );
}

export async function saveSiteSettings(payload) {
  const existing = await getSiteSettings();
  const normalized = normalizeSiteSettings({
    ...existing,
    ...payload,
    hero: { ...existing.hero, ...(payload.hero || {}) },
    contact: { ...existing.contact, ...(payload.contact || {}) },
    factoryTour: Array.isArray(payload.factoryTour) ? payload.factoryTour : existing.factoryTour,
    faqs: Array.isArray(payload.faqs) ? payload.faqs : existing.faqs,
    sectionVisibility: {
      ...(existing.sectionVisibility || {}),
      ...(payload.sectionVisibility || {}),
    },
    branding: {
      ...(existing.branding || {}),
      ...(payload.branding || {}),
    },
    updatedAt: new Date().toISOString(),
  });

  const sb = getSupabase();
  if (sb) {
    const row = {
      id: 'default',
      hero: normalized.hero,
      contact: normalized.contact,
      factory_tour: normalized.factoryTour,
      faqs: normalized.faqs,
      section_visibility: normalized.sectionVisibility,
      branding: normalized.branding,
      updated_at: normalized.updatedAt,
    };
    const { error } = await sb.from('site_settings').upsert(row, { onConflict: 'id' });
    if (
      error &&
      (String(error.message || '').includes('section_visibility') ||
        String(error.message || '').includes('branding'))
    ) {
      const { error: fallbackErr } = await sb.from('site_settings').upsert(
        {
          id: 'default',
          hero: {
            ...normalized.hero,
            sectionVisibility: normalized.sectionVisibility,
            branding: normalized.branding,
          },
          contact: normalized.contact,
          factory_tour: normalized.factoryTour,
          faqs: normalized.faqs,
          updated_at: normalized.updatedAt,
        },
        { onConflict: 'id' }
      );
      if (fallbackErr) throw new Error(fallbackErr.message);
      return normalized;
    }
    if (error) throw new Error(error.message);
    return normalized;
  }

  const db = readLocalDb();
  db.siteSettings = normalized;
  writeLocalDb(db);
  return normalized;
}

function inferAlgorithmFromSvgKey(svgRendererKey) {
  if (svgRendererKey === 'rigid-gift-box') return 'rigid_lid_base';
  if (svgRendererKey === 'slide-box') return 'drawer_slide';
  if (svgRendererKey === 'tube') return 'paper_tube';
  return 'folding_tuck_end';
}

function inferSvgKeyFromAlgorithm(algorithmKey, fallback = 'folding-carton') {
  if (algorithmKey === 'rigid_lid_base') return 'rigid-gift-box';
  if (algorithmKey === 'drawer_slide') return 'slide-box';
  if (algorithmKey === 'paper_tube') return 'tube';
  if (algorithmKey === 'folding_tuck_end') return 'folding-carton';
  return fallback;
}

function normalizeDimRange(raw, defaults) {
  const min = Math.max(5, Number(raw?.min ?? defaults.min));
  const max = Math.max(min + 5, Number(raw?.max ?? defaults.max));
  const def = Math.min(max, Math.max(min, Number(raw?.default ?? defaults.default)));
  return { default: def, min, max };
}

function normalizeDimensionsSpec(raw, algorithmKey, idHint) {
  const seed = SEED_CAD_TEMPLATES.find((s) => s.id === idHint);
  const fallback = seed?.dimensions || (
    algorithmKey === 'paper_tube'
      ? {
          length: { default: 32, min: 18, max: 95 },
          width: { default: 30, min: 16, max: 92 },
          height: { default: 112, min: 55, max: 220 },
        }
      : algorithmKey === 'rigid_lid_base'
      ? {
          length: { default: 140, min: 55, max: 320 },
          width: { default: 95, min: 45, max: 240 },
          height: { default: 48, min: 22, max: 140 },
        }
      : algorithmKey === 'drawer_slide'
      ? {
          length: { default: 98, min: 50, max: 240 },
          width: { default: 68, min: 35, max: 180 },
          height: { default: 24, min: 14, max: 85 },
        }
      : {
          length: { default: 50, min: 25, max: 220 },
          width: { default: 26, min: 15, max: 140 },
          height: { default: 110, min: 40, max: 240 },
        }
  );
  return {
    length: normalizeDimRange(raw?.length, fallback.length),
    width: normalizeDimRange(raw?.width, fallback.width),
    height: normalizeDimRange(raw?.height, fallback.height),
  };
}

function normalizeCadTemplateRecord(t) {
  const algorithmKey = [
    'folding_tuck_end',
    'rigid_lid_base',
    'drawer_slide',
    'paper_tube',
    'custom_svg',
  ].includes(t.algorithmKey)
    ? t.algorithmKey
    : inferAlgorithmFromSvgKey(t.svgRendererKey);
  const svgRendererKey = t.svgRendererKey || inferSvgKeyFromAlgorithm(algorithmKey);
  const status = resolvePublishStatus(t.status, t.isActive, 'published');
  return {
    ...t,
    svgRendererKey,
    algorithmKey,
    status,
    isActive: status === 'published',
    dimensions: normalizeDimensionsSpec(t.dimensions, algorithmKey, t.id),
    customSvgTemplate: String(t.customSvgTemplate || ''),
  };
}

function mapCadFromDb(row) {
  return normalizeCadTemplateRecord({
    id: row.id,
    code: row.code || '',
    internalNameZh: row.internal_name_zh || '',
    nameEn: row.name_en,
    categoryLabel: row.category_label || '',
    stepsSummaryEn: row.steps_summary_en || '',
    svgRendererKey: row.svg_renderer_key || 'folding-carton',
    algorithmKey: row.algorithm_key || undefined,
    dimensions: row.dimensions || undefined,
    customSvgTemplate: row.custom_svg_template || '',
    previewImageUrl: row.preview_image_url || '/media/product-folding-carton.jpg',
    dielineFileUrl: row.dieline_file_url || '',
    dielineFileName: row.dieline_file_name || '',
    isActive: row.is_active !== false,
    sortOrder: Number(row.sort_order ?? 100),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

function mapCadToDb(t) {
  const norm = normalizeCadTemplateRecord(t);
  return {
    id: norm.id,
    code: norm.code || '',
    internal_name_zh: norm.internalNameZh || '',
    name_en: norm.nameEn,
    category_label: norm.categoryLabel || '',
    steps_summary_en: norm.stepsSummaryEn || '',
    svg_renderer_key: norm.svgRendererKey || 'folding-carton',
    algorithm_key: norm.algorithmKey,
    dimensions: norm.dimensions,
    custom_svg_template: norm.customSvgTemplate || '',
    preview_image_url: norm.previewImageUrl || '',
    dieline_file_url: norm.dielineFileUrl || '',
    dieline_file_name: norm.dielineFileName || '',
    is_active: norm.isActive !== false,
    sort_order: Number(norm.sortOrder ?? 100),
    updated_at: norm.updatedAt || new Date().toISOString(),
  };
}

function sanitizePublicCadTemplate(t) {
  const { internalNameZh: _zh, ...publicFields } = normalizeCadTemplateRecord(t);
  return publicFields;
}

export async function listCadTemplates(includeInactive = false) {
  const sb = getSupabase();
  if (sb) {
    let query = sb.from('cad_templates').select('*').order('sort_order', { ascending: true });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (!error && Array.isArray(data) && data.length > 0) {
      const items = data.map(mapCadFromDb);
      return includeInactive ? items : items.map(sanitizePublicCadTemplate);
    }
  }
  const db = readLocalDb();
  const list = [...(db.cadTemplates || SEED_CAD_TEMPLATES)]
    .map(normalizeCadTemplateRecord)
    .sort((a, b) => Number(a.sortOrder ?? 100) - Number(b.sortOrder ?? 100));
  const filtered = includeInactive
    ? list
    : list.filter((t) => t.status === 'published' && t.isActive !== false);
  return includeInactive ? filtered : filtered.map(sanitizePublicCadTemplate);
}

export async function upsertCadTemplate(payload) {
  const now = new Date().toISOString();
  const rawId =
    String(payload.id || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '') ||
    String(payload.nameEn || 'cad-template')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const algorithmKey = [
    'folding_tuck_end',
    'rigid_lid_base',
    'drawer_slide',
    'paper_tube',
    'custom_svg',
  ].includes(payload.algorithmKey)
    ? payload.algorithmKey
    : inferAlgorithmFromSvgKey(payload.svgRendererKey);

  const svgRendererKey = String(
    payload.svgRendererKey || inferSvgKeyFromAlgorithm(algorithmKey)
  ).trim();

  const idVal = rawId || `cad-${Date.now()}`;
  const cadStatus = resolvePublishStatus(
    payload.status,
    payload.isActive,
    payload.id ? 'published' : 'draft'
  );
  const normalized = normalizeCadTemplateRecord({
    id: idVal,
    code: String(payload.code || `CAD-${Date.now().toString().slice(-3)}`).trim(),
    internalNameZh: String(payload.internalNameZh || '').trim(),
    nameEn: String(payload.nameEn || 'Custom CAD Dieline').trim(),
    categoryLabel: String(payload.categoryLabel || 'Standard Retail & Rigid Track').trim(),
    stepsSummaryEn: String(payload.stepsSummaryEn || '').trim(),
    svgRendererKey,
    algorithmKey,
    dimensions: normalizeDimensionsSpec(payload.dimensions, algorithmKey, idVal),
    customSvgTemplate: String(payload.customSvgTemplate || ''),
    previewImageUrl: String(payload.previewImageUrl || '/media/product-folding-carton.jpg').trim(),
    dielineFileUrl: String(payload.dielineFileUrl || '').trim(),
    dielineFileName: String(payload.dielineFileName || '').trim(),
    status: cadStatus,
    isActive: cadStatus === 'published',
    sortOrder: Number(payload.sortOrder ?? 50),
    createdAt: payload.createdAt || now,
    updatedAt: now,
  });

  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('cad_templates')
      .upsert(mapCadToDb(normalized), { onConflict: 'id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapCadFromDb(data);
  }

  const db = readLocalDb();
  const list = Array.isArray(db.cadTemplates) ? db.cadTemplates : [...SEED_CAD_TEMPLATES];
  const idx = list.findIndex((t) => t.id === normalized.id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...normalized, createdAt: list[idx].createdAt || now };
  } else {
    list.push(normalized);
  }
  db.cadTemplates = list;
  writeLocalDb(db);
  return normalized;
}

export async function deleteCadTemplate(id) {
  const sb = getSupabase();
  if (sb) {
    const { data: existing } = await sb
      .from('cad_templates')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (existing) {
      const tpl = mapCadFromDb(existing);
      await saveTrashRecord({
        id: `trash-cad-${id}-${Date.now()}`,
        entityType: 'cad_template',
        entityId: tpl.id,
        titleEn: `${tpl.code ? `[${tpl.code}] ` : ''}${tpl.nameEn}`,
        titleZh: tpl.internalNameZh
          ? `${tpl.code ? `[${tpl.code}] ` : ''}${tpl.internalNameZh}`
          : `${tpl.code ? `[${tpl.code}] ` : ''}${tpl.nameEn}`,
        subtitle: `${tpl.categoryLabel || ''} · ${tpl.svgRendererKey}`,
        previewUrl: tpl.previewImageUrl || '/media/product-folding-carton.jpg',
        deletedAt: new Date().toISOString(),
        payload: tpl,
      });
    }
    const { error } = await sb.from('cad_templates').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { deleted: true, trashed: true };
  }
  const db = readLocalDb();
  const list = Array.isArray(db.cadTemplates) ? db.cadTemplates : [];
  const target = list.find((t) => t.id === id);
  if (target) {
    const trashEntry = {
      id: `trash-cad-${id}-${Date.now()}`,
      entityType: 'cad_template',
      entityId: target.id,
      titleEn: `${target.code ? `[${target.code}] ` : ''}${target.nameEn}`,
      titleZh: target.internalNameZh
        ? `${target.code ? `[${target.code}] ` : ''}${target.internalNameZh}`
        : `${target.code ? `[${target.code}] ` : ''}${target.nameEn}`,
      subtitle: `${target.categoryLabel || ''} · ${target.svgRendererKey}`,
      previewUrl: target.previewImageUrl || '/media/product-folding-carton.jpg',
      deletedAt: new Date().toISOString(),
      payload: target,
    };
    db.trashItems = [trashEntry, ...(db.trashItems || [])];
  }
  db.cadTemplates = list.filter((t) => t.id !== id);
  writeLocalDb(db);
  return { deleted: true, trashed: true };
}

// ==================== TRASH & REFERENCE GUARDRAIL ====================
function mapTrashFromDb(row) {
  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    titleEn: row.title_en || '',
    titleZh: row.title_zh || row.title_en || '',
    subtitle: row.subtitle || '',
    previewUrl: row.preview_url || '',
    mediaKind: row.media_kind || undefined,
    mediaSource: row.media_source || undefined,
    sizeBytes: row.size_bytes !== null && row.size_bytes !== undefined ? Number(row.size_bytes) : undefined,
    deletedAt: row.deleted_at || new Date().toISOString(),
    payload: row.payload || {},
  };
}

function mapTrashToDb(item) {
  return {
    id: item.id,
    entity_type: item.entityType,
    entity_id: item.entityId,
    title_en: item.titleEn || '',
    title_zh: item.titleZh || '',
    subtitle: item.subtitle || '',
    preview_url: item.previewUrl || '',
    media_kind: item.mediaKind || null,
    media_source: item.mediaSource || null,
    size_bytes: item.sizeBytes ?? null,
    payload: item.payload || {},
    deleted_at: item.deletedAt || new Date().toISOString(),
  };
}

async function saveTrashRecord(item) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('trash_items')
      .upsert(mapTrashToDb(item), { onConflict: 'id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapTrashFromDb(data);
  }
  const db = readLocalDb();
  db.trashItems = [item, ...(db.trashItems || []).filter((t) => t.id !== item.id)];
  writeLocalDb(db);
  return item;
}

export async function listTrashItems() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('trash_items')
      .select('*')
      .order('deleted_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      return data.map(mapTrashFromDb);
    }
  }
  const db = readLocalDb();
  return [...(db.trashItems || [])].sort(
    (a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()
  );
}

export async function findMediaReferences(targetUrl) {
  const needle = String(targetUrl || '').trim();
  if (!needle) return [];

  const [siteSettings, products, cadTemplates, blogPosts] = await Promise.all([
    getSiteSettings(),
    listProducts(true),
    listCadTemplates(true),
    listBlogPosts(true),
  ]);

  const refs = [];
  if (siteSettings.hero?.videoUrl === needle) {
    refs.push({
      scope: 'hero',
      labelEn: 'Homepage Hero Background Video',
      labelZh: '首页首屏（Hero）背景大视频',
    });
  }
  if (siteSettings.hero?.posterUrl === needle) {
    refs.push({
      scope: 'hero',
      labelEn: 'Homepage Hero Poster Image',
      labelZh: '首页首屏（Hero）视频封面海报图',
    });
  }
  if (siteSettings.branding?.logoUrl === needle) {
    refs.push({
      scope: 'hero',
      labelEn: 'Primary Brand Logo',
      labelZh: '全站品牌主 Logo',
    });
  }
  if (siteSettings.branding?.logoLightUrl === needle) {
    refs.push({
      scope: 'hero',
      labelEn: 'Dark-Background / Inverted Brand Logo',
      labelZh: '深色背景反白 Logo',
    });
  }
  if (siteSettings.branding?.faviconUrl === needle) {
    refs.push({
      scope: 'hero',
      labelEn: 'Browser Tab Favicon Icon',
      labelZh: '浏览器标签页 Favicon 图标',
    });
  }

  for (const st of siteSettings.factoryTour || []) {
    if (st.imageUrl === needle || st.videoUrl === needle) {
      refs.push({
        scope: 'factory_tour',
        labelEn: `Visual Factory Tour: ${st.title || st.stationCode}`,
        labelZh: `数字验厂画廊工位：${st.title || st.stationCode}`,
      });
    }
  }

  for (const p of products) {
    if (p.imageUrl === needle || p.demoVideoUrl === needle) {
      const displayZh = p.internalNameZh ? `${p.sku} (${p.internalNameZh})` : `${p.sku} (${p.name})`;
      refs.push({
        scope: 'product',
        labelEn: `Product: ${p.sku} (${p.name})`,
        labelZh: `产品引用：${displayZh}`,
      });
    }
  }

  for (const tpl of cadTemplates) {
    if (tpl.previewImageUrl === needle || tpl.dielineFileUrl === needle) {
      const displayZh = tpl.internalNameZh || tpl.nameEn;
      refs.push({
        scope: 'cad_template',
        labelEn: `CAD Template: ${tpl.code || tpl.id} (${tpl.nameEn})`,
        labelZh: `CAD 刀模模板：${tpl.code || tpl.id} (${displayZh})`,
      });
    }
  }

  for (const post of blogPosts) {
    if (post.coverImageUrl === needle) {
      refs.push({
        scope: 'blog',
        labelEn: `SEO Blog Post: ${post.title}`,
        labelZh: `SEO 博客文章封面：${post.title}`,
      });
    }
  }

  return refs;
}

// ==================== MEDIA LIBRARY & UPLOADS ====================
function detectKind(filename) {
  const ext = extname(filename).toLowerCase();
  if (['.mp4', '.webm', '.mov'].includes(ext)) return 'video';
  if (['.pdf', '.ai'].includes(ext)) return 'document';
  return 'image';
}

async function scanAllMediaFilesRaw() {
  const assets = [];

  if (existsSync(STATIC_MEDIA_DIR)) {
    for (const file of readdirSync(STATIC_MEDIA_DIR)) {
      if (file.startsWith('.')) continue;
      const full = resolve(STATIC_MEDIA_DIR, file);
      const st = statSync(full);
      if (!st.isFile()) continue;
      assets.push({
        name: file,
        url: `/media/${file}`,
        source: 'factory-static',
        kind: detectKind(file),
        sizeBytes: st.size,
        updatedAt: st.mtime.toISOString(),
      });
    }
  }

  if (existsSync(UPLOADS_DIR)) {
    for (const file of readdirSync(UPLOADS_DIR)) {
      if (file.startsWith('.')) continue;
      const full = resolve(UPLOADS_DIR, file);
      const st = statSync(full);
      if (!st.isFile()) continue;
      const kind = detectKind(file);
      const url = `/uploads/${file}`;
      const videoOptimization = kind === 'video' ? getVideoOptimizationForUrl(url) : null;
      assets.push({
        name: file,
        url,
        source: 'uploaded',
        kind,
        sizeBytes: st.size,
        updatedAt: st.mtime.toISOString(),
        ...(videoOptimization ? { videoOptimization } : {}),
      });
    }
  }

  const sb = getSupabase();
  if (sb) {
    try {
      const { data } = await sb.storage.from('media').list('', {
        limit: 100,
        sortBy: { column: 'created_at', order: 'desc' },
      });
      if (Array.isArray(data)) {
        for (const obj of data) {
          if (!obj.name || obj.name.startsWith('.')) continue;
          const { data: pub } = sb.storage.from('media').getPublicUrl(obj.name);
          assets.push({
            name: obj.name,
            url: pub.publicUrl,
            source: 'supabase-storage',
            kind: detectKind(obj.name),
            sizeBytes: Number(obj.metadata?.size || 0),
            updatedAt: obj.updated_at || obj.created_at || new Date().toISOString(),
          });
        }
      }
    } catch {
      // Ignore storage list error if bucket not yet configured
    }
  }

  return assets.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export async function listMediaFiles() {
  const [rawAssets, trashItems] = await Promise.all([scanAllMediaFilesRaw(), listTrashItems()]);
  const trashedUrls = new Set(
    trashItems.filter((t) => t.entityType === 'media').map((t) => t.entityId)
  );
  return rawAssets.filter((a) => !trashedUrls.has(a.url));
}

export async function softDeleteMedia(targetUrl) {
  const rawAssets = await scanAllMediaFilesRaw();
  const asset = rawAssets.find((a) => a.url === targetUrl);
  if (!asset) {
    const err = new Error(`Media asset not found: ${targetUrl}`);
    err.statusCode = 404;
    throw err;
  }

  const existingTrash = await listTrashItems();
  const already = existingTrash.find(
    (t) => t.entityType === 'media' && t.entityId === asset.url
  );
  if (already) return already;

  const entry = {
    id: `trash-media-${Date.now()}-${randomUUID().slice(0, 6)}`,
    entityType: 'media',
    entityId: asset.url,
    titleEn: asset.name,
    titleZh: asset.name,
    subtitle: `${asset.kind.toUpperCase()} · ${asset.url}`,
    previewUrl: asset.url,
    mediaKind: asset.kind,
    mediaSource: asset.source,
    sizeBytes: asset.sizeBytes,
    deletedAt: new Date().toISOString(),
    payload: asset,
  };
  return saveTrashRecord(entry);
}

async function purgeMediaPhysicalFile(asset) {
  if (!asset || !asset.name) return false;
  const safeName = basename(String(asset.name));
  if (!safeName || safeName === '.' || safeName === '..') return false;

  let removed = false;
  if (asset.source === 'uploaded') {
    for (const dir of [UPLOADS_DIR, DIST_UPLOADS_DIR]) {
      const target = resolve(dir, safeName);
      if (existsSync(target)) {
        unlinkSync(target);
        removed = true;
      }
    }
    if (removeVideoOptimizationForFilename(safeName)) {
      removed = true;
    }
  } else if (asset.source === 'factory-static') {
    for (const dir of [STATIC_MEDIA_DIR, DIST_STATIC_MEDIA_DIR]) {
      const target = resolve(dir, safeName);
      if (existsSync(target)) {
        unlinkSync(target);
        removed = true;
      }
    }
  } else if (asset.source === 'supabase-storage') {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.storage.from('media').remove([safeName]);
      if (!error) removed = true;
    }
  }
  return removed;
}

export async function restoreTrashItem(trashId) {
  const items = await listTrashItems();
  const item = items.find((t) => t.id === trashId);
  if (!item) {
    const err = new Error('Trash item not found.');
    err.statusCode = 404;
    throw err;
  }

  if (item.entityType === 'product' && item.payload) {
    await upsertProduct(item.payload);
  } else if (item.entityType === 'cad_template' && item.payload) {
    await upsertCadTemplate(item.payload);
  }

  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('trash_items').delete().eq('id', trashId);
    if (error) throw new Error(error.message);
  } else {
    const db = readLocalDb();
    db.trashItems = (db.trashItems || []).filter((t) => t.id !== trashId);
    writeLocalDb(db);
  }

  return { restored: true, item };
}

export async function permanentlyDeleteTrashItem(trashId) {
  const items = await listTrashItems();
  const item = items.find((t) => t.id === trashId);
  if (!item) {
    const err = new Error('Trash item not found.');
    err.statusCode = 404;
    throw err;
  }

  let physicallyRemoved = false;
  if (item.entityType === 'media') {
    physicallyRemoved = await purgeMediaPhysicalFile(item.payload || {
      name: basename(item.entityId),
      source: item.mediaSource || 'uploaded',
    });
  }

  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('trash_items').delete().eq('id', trashId);
    if (error) throw new Error(error.message);
  } else {
    const db = readLocalDb();
    db.trashItems = (db.trashItems || []).filter((t) => t.id !== trashId);
    writeLocalDb(db);
  }

  return { deleted: true, physicallyRemoved };
}

export async function emptyTrash() {
  const items = await listTrashItems();
  for (const item of items) {
    if (item.entityType === 'media') {
      await purgeMediaPhysicalFile(item.payload || {
        name: basename(item.entityId),
        source: item.mediaSource || 'uploaded',
      });
    }
  }

  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('trash_items').delete().neq('id', '');
    if (error) throw new Error(error.message);
  } else {
    const db = readLocalDb();
    db.trashItems = [];
    writeLocalDb(db);
  }

  return { emptied: true, count: items.length };
}

const ALLOWED_MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/svg+xml': '.svg',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'application/pdf': '.pdf',
  'application/postscript': '.ai',
  'application/illustrator': '.ai',
};

const EXT_TO_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.pdf': 'application/pdf',
  '.ai': 'application/postscript',
};

function inferMimeFromFilename(rawFilename) {
  const ext = extname(String(rawFilename || '')).toLowerCase();
  return EXT_TO_MIME[ext] || '';
}

export async function saveUploadedMedia(buffer, contentType, rawFilename) {
  let mime = String(contentType || '').split(';')[0].trim().toLowerCase();
  const rawExt = extname(String(rawFilename || '')).toLowerCase();
  if (
    !mime ||
    mime === 'application/octet-stream' ||
    (rawExt === '.svg' && (mime === 'text/plain' || mime === 'text/xml' || mime === 'application/xml'))
  ) {
    mime = inferMimeFromFilename(rawFilename);
  }
  let mappedExt = ALLOWED_MIME_EXT[mime];
  if (rawExt === '.ai' && mime === 'application/pdf') {
    // Many systems label .ai files (PDF-compatible Illustrator files) as application/pdf
    mappedExt = '.ai';
  }
  if (!mappedExt) {
    const err = new Error(
      `Unsupported media format (${mime || 'unknown'}). Allowed: JPG, PNG, WebP, AVIF, SVG, ICO, MP4, MOV, WebM, PDF, AI.`
    );
    err.statusCode = 415;
    throw err;
  }

  const isVideo = mime.startsWith('video/');
  const isDocument = mappedExt === '.pdf' || mappedExt === '.ai';
  const maxBytes = isVideo
    ? 100 * 1024 * 1024
    : isDocument
    ? 25 * 1024 * 1024
    : 8 * 1024 * 1024;
  if (buffer.length > maxBytes) {
    const err = new Error(
      `File (${(buffer.length / (1024 * 1024)).toFixed(1)} MB) exceeds ${
        isVideo ? '100 MB video' : isDocument ? '25 MB CAD document' : '8 MB image'
      } upload limit.`
    );
    err.statusCode = 413;
    throw err;
  }

  const baseRaw = String(rawFilename || 'asset')
    .replace(/^.*[\\/]/, '')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-|-$/g, '') || 'asset';

  const uniqueName = `${baseRaw}-${Date.now()}${mappedExt}`;
  const kind = isVideo ? 'video' : isDocument ? 'document' : 'image';

  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.storage.from('media').upload(uniqueName, buffer, {
      contentType: mime,
      upsert: false,
    });
    if (error) throw new Error(error.message);
    const { data: pub } = sb.storage.from('media').getPublicUrl(uniqueName);
    return {
      name: uniqueName,
      url: pub.publicUrl,
      source: 'supabase-storage',
      kind,
      sizeBytes: buffer.length,
      updatedAt: new Date().toISOString(),
    };
  }

  ensureLocalDb();
  const destPath = resolve(UPLOADS_DIR, uniqueName);
  writeFileSync(destPath, buffer);
  const url = `/uploads/${uniqueName}`;
  const videoOptimization = isVideo
    ? enqueueVideoTranscode({
        filePath: destPath,
        filename: uniqueName,
        originalUrl: url,
        sizeBytes: buffer.length,
      })
    : undefined;
  return {
    name: uniqueName,
    url,
    source: 'uploaded',
    kind,
    sizeBytes: buffer.length,
    updatedAt: new Date().toISOString(),
    ...(videoOptimization ? { videoOptimization } : {}),
  };
}

// ==================== MULTI-USER RBAC & AUDIT LOGS ====================
function normalizeOptionalEmail(value) {
  const clean = String(value ?? '').trim().toLowerCase();
  if (!clean) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    const err = new Error('Please enter a valid email address or leave it blank.');
    err.statusCode = 400;
    throw err;
  }
  return clean;
}

function mapUserFromDb(row) {
  const role = ['super_admin', 'sales_rep', 'content_editor'].includes(row.role)
    ? row.role
    : 'sales_rep';
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email || '',
    passwordHash: row.password_hash || '',
    role,
    permissions: sanitizePermissions(role, row.permissions),
    isActive: row.is_active !== false,
    lastLoginAt: row.last_login_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sanitizeUserForClient(u) {
  if (!u) return null;
  const { passwordHash: _pw, ...safe } = u;
  return {
    ...safe,
    permissions: sanitizePermissions(u.role, u.permissions),
  };
}

export async function listAdminUsers() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('admin_users')
      .select('*')
      .order('created_at', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data.map(mapUserFromDb).map(sanitizeUserForClient);
    }
  }
  const db = readLocalDb();
  return (db.users || []).map(sanitizeUserForClient);
}

export async function getAdminUserById(id) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('admin_users').select('*').eq('id', id).maybeSingle();
    if (!error && data) return sanitizeUserForClient(mapUserFromDb(data));
  }
  const db = readLocalDb();
  const found = (db.users || []).find((u) => u.id === id);
  return sanitizeUserForClient(found);
}

export async function getAdminUserByEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('admin_users')
      .select('*')
      .ilike('email', clean)
      .maybeSingle();
    if (!error && data) return sanitizeUserForClient(mapUserFromDb(data));
  }
  const db = readLocalDb();
  const found = (db.users || []).find(
    (u) => u.email && u.email.toLowerCase() === clean
  );
  return sanitizeUserForClient(found);
}

export async function authenticateAdminUser(identifier, password) {
  const cleanId = String(identifier || '').trim().toLowerCase();
  const pw = String(password || '');
  if (!cleanId || !pw) return null;

  const sb = getSupabase();
  if (sb) {
    const { data } = await sb
      .from('admin_users')
      .select('*')
      .or(`email.ilike.${cleanId},username.ilike.${cleanId}`)
      .maybeSingle();
    if (data) {
      const full = mapUserFromDb(data);
      if (!verifyPassword(pw, full.passwordHash)) return null;
      if (!full.isActive) {
        const err = new Error('This staff account has been disabled by the Super Admin.');
        err.statusCode = 403;
        throw err;
      }
      const now = new Date().toISOString();
      await sb.from('admin_users').update({ last_login_at: now }).eq('id', full.id);
      return sanitizeUserForClient({ ...full, lastLoginAt: now });
    }
  }

  const db = readLocalDb();
  // Ensure default super admin exists & stays synced if env config changed cleanly
  const idx = (db.users || []).findIndex(
    (u) =>
      (u.username && u.username.toLowerCase() === cleanId) ||
      (u.email && u.email.toLowerCase() === cleanId)
  );
  if (idx < 0) {
    // Also fallback check env credentials against super admin
    const cfg = getConfig();
    if (
      (cleanId === cfg.adminEmail.toLowerCase() || cleanId === 'admin') &&
      pw === cfg.adminPassword
    ) {
      const superAdmin = buildDefaultSuperAdmin();
      superAdmin.lastLoginAt = new Date().toISOString();
      db.users = [superAdmin, ...(db.users || []).filter((u) => u.id !== superAdmin.id)];
      writeLocalDb(db);
      return sanitizeUserForClient(superAdmin);
    }
    return null;
  }

  const target = db.users[idx];
  const cfg = getConfig();
  const matchesEnvSuperAdmin =
    target.id === 'user-super-admin' &&
    (cleanId === cfg.adminEmail.toLowerCase() || cleanId === 'admin') &&
    pw === cfg.adminPassword;

  if (!matchesEnvSuperAdmin && !verifyPassword(pw, target.passwordHash)) {
    return null;
  }
  if (target.isActive === false) {
    const err = new Error('This staff account has been disabled by the Super Admin.');
    err.statusCode = 403;
    throw err;
  }

  const now = new Date().toISOString();
  db.users[idx] = { ...target, lastLoginAt: now };
  writeLocalDb(db);
  return sanitizeUserForClient(db.users[idx]);
}

export async function createAdminUser(payload) {
  const name = String(payload.name || '').trim();
  const email = normalizeOptionalEmail(payload.email);
  const username = String(payload.username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '');
  const password = String(payload.password || '');
  const role = ['super_admin', 'sales_rep', 'content_editor'].includes(payload.role)
    ? payload.role
    : 'sales_rep';
  const permissions = sanitizePermissions(role, payload.permissions);

  if (!name || !username) {
    const err = new Error('Name and username are required.');
    err.statusCode = 400;
    throw err;
  }
  if (password.length < 6) {
    const err = new Error('Initial password must be at least 6 characters.');
    err.statusCode = 400;
    throw err;
  }

  const now = new Date().toISOString();
  const newUser = {
    id: `user-${randomUUID().slice(0, 8)}`,
    name,
    username,
    email,
    passwordHash: hashPassword(password),
    role,
    permissions,
    isActive: payload.isActive !== false,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };

  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('admin_users')
      .insert({
        id: newUser.id,
        name: newUser.name,
        username: newUser.username,
        email: newUser.email || null,
        password_hash: newUser.passwordHash,
        role: newUser.role,
        permissions: newUser.permissions,
        is_active: newUser.isActive,
        created_at: now,
        updated_at: now,
      })
      .select()
      .single();
    if (error) {
      const err = new Error(error.message);
      err.statusCode = error.code === '23505' ? 409 : 400;
      throw err;
    }
    return sanitizeUserForClient(mapUserFromDb(data));
  }

  const db = readLocalDb();
  const duplicate = (db.users || []).find(
    (u) =>
      String(u.username || '').toLowerCase() === username ||
      (email && u.email && u.email.toLowerCase() === email)
  );
  if (duplicate) {
    const err = new Error(
      String(duplicate.username || '').toLowerCase() === username
        ? 'An account with this username already exists.'
        : 'An account with this email already exists.'
    );
    err.statusCode = 409;
    throw err;
  }
  db.users = [...(db.users || []), newUser];
  writeLocalDb(db);
  return sanitizeUserForClient(newUser);
}

export async function updateAdminUser(id, payload) {
  const db = readLocalDb();
  const users = db.users || [];
  const existing = users.find((u) => u.id === id);
  if (!existing) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  const nextRole = ['super_admin', 'sales_rep', 'content_editor'].includes(payload.role)
    ? payload.role
    : existing.role;
  const nextActive = payload.isActive !== undefined ? Boolean(payload.isActive) : existing.isActive;

  // Guard: never disable or demote the last active Super Admin
  const activeSuperAdmins = users.filter((u) => u.role === 'super_admin' && u.isActive !== false);
  if (
    existing.role === 'super_admin' &&
    activeSuperAdmins.length <= 1 &&
    (nextRole !== 'super_admin' || !nextActive)
  ) {
    const err = new Error('Cannot disable or demote the last active Super Admin.');
    err.statusCode = 400;
    throw err;
  }

  const nextName = String(payload.name ?? existing.name).trim();
  const nextEmail =
    payload.email !== undefined
      ? normalizeOptionalEmail(payload.email)
      : String(existing.email || '').trim().toLowerCase();
  const nextUsername = String(payload.username ?? existing.username)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '');
  if (!nextName || !nextUsername) {
    const err = new Error('Name and username are required.');
    err.statusCode = 400;
    throw err;
  }
  const duplicate = users.find(
    (u) =>
      u.id !== id &&
      (String(u.username || '').toLowerCase() === nextUsername ||
        (nextEmail && u.email && u.email.toLowerCase() === nextEmail))
  );
  if (duplicate) {
    const err = new Error(
      String(duplicate.username || '').toLowerCase() === nextUsername
        ? 'Another account already uses that username.'
        : 'Another account already uses that email.'
    );
    err.statusCode = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const updated = {
    ...existing,
    name: nextName,
    username: nextUsername,
    email: nextEmail,
    role: nextRole,
    permissions: sanitizePermissions(
      nextRole,
      payload.permissions !== undefined ? payload.permissions : existing.permissions
    ),
    isActive: nextActive,
    updatedAt: now,
  };

  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('admin_users')
      .update({
        name: updated.name,
        username: updated.username,
        email: updated.email || null,
        role: updated.role,
        permissions: updated.permissions,
        is_active: updated.isActive,
        updated_at: now,
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return sanitizeUserForClient(mapUserFromDb(data));
  }

  const idx = users.findIndex((u) => u.id === id);
  db.users[idx] = updated;
  writeLocalDb(db);
  return sanitizeUserForClient(updated);
}

export async function resetAdminUserPassword(id, newPassword) {
  const pw = String(newPassword || '');
  if (pw.length < 6) {
    const err = new Error('New password must be at least 6 characters.');
    err.statusCode = 400;
    throw err;
  }
  const passwordHash = hashPassword(pw);
  const now = new Date().toISOString();

  const sb = getSupabase();
  if (sb) {
    const { error } = await sb
      .from('admin_users')
      .update({ password_hash: passwordHash, updated_at: now })
      .eq('id', id);
    if (error) throw new Error(error.message);
    return { updated: true };
  }

  const db = readLocalDb();
  const idx = (db.users || []).findIndex((u) => u.id === id);
  if (idx < 0) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }
  db.users[idx] = { ...db.users[idx], passwordHash, updatedAt: now };
  writeLocalDb(db);
  return { updated: true };
}

export async function deleteAdminUser(id, actingUserId) {
  if (id === actingUserId) {
    const err = new Error('You cannot delete your own currently signed-in account.');
    err.statusCode = 400;
    throw err;
  }

  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('admin_users').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { deleted: true };
  }

  const db = readLocalDb();
  const users = db.users || [];
  const target = users.find((u) => u.id === id);
  if (!target) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }
  const activeSuperAdmins = users.filter((u) => u.role === 'super_admin' && u.isActive !== false);
  if (target.role === 'super_admin' && activeSuperAdmins.length <= 1) {
    const err = new Error('Cannot delete the last active Super Admin.');
    err.statusCode = 400;
    throw err;
  }
  db.users = users.filter((u) => u.id !== id);
  writeLocalDb(db);
  return { deleted: true };
}

export async function recordAuditLog({ actor, action, target = '' }) {
  if (!actor) return null;
  const entry = {
    id: `log-${Date.now()}-${randomUUID().slice(0, 6)}`,
    actorId: actor.id || 'system',
    actorName: actor.name || actor.email || 'Admin',
    actorRole: actor.role || 'super_admin',
    action: String(action || ''),
    target: String(target || ''),
    at: new Date().toISOString(),
  };

  const sb = getSupabase();
  if (sb) {
    await sb.from('audit_logs').insert({
      id: entry.id,
      actor_id: entry.actorId,
      actor_name: entry.actorName,
      actor_role: entry.actorRole,
      action: entry.action,
      target: entry.target,
      at: entry.at,
    });
    return entry;
  }

  const db = readLocalDb();
  db.auditLogs = [entry, ...(db.auditLogs || [])].slice(0, 120);
  writeLocalDb(db);
  return entry;
}

export async function listAuditLogs() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('audit_logs')
      .select('*')
      .order('at', { ascending: false })
      .limit(100);
    if (!error && Array.isArray(data)) {
      return data.map((r) => ({
        id: r.id,
        actorId: r.actor_id,
        actorName: r.actor_name,
        actorRole: r.actor_role,
        action: r.action,
        target: r.target,
        at: r.at,
      }));
    }
  }
  const db = readLocalDb();
  return [...(db.auditLogs || [])];
}
