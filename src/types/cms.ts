import { PersonaType } from '../data/personas';
import { RoiSnapshot } from '../components/RoiCalculator';
import { StructureId } from '../data/structures';
import { FactoryTourItem } from '../data/factoryTour';
import { FaqEntry } from '../data/faq';

export type InquiryStatus = 'new' | 'quoted' | 'sample_sent' | 'won' | 'archived';
export type PublishStatus = 'published' | 'draft';

export interface SectionVisibility {
  headerPersonaSwitcher: boolean;
  retailRigid: boolean;
  crPackaging: boolean;
  printFinishes: boolean;
  studio3D: boolean;
  cadDielineLab: boolean;
  factoryTour: boolean;
  roiCalculator: boolean;
  personaSection: boolean;
  technicalArchive: boolean;
  complianceMatrix: boolean;
  blogInsights: boolean;
  faqSection: boolean;
}

export const DEFAULT_SECTION_VISIBILITY: SectionVisibility = {
  headerPersonaSwitcher: true,
  retailRigid: true,
  crPackaging: true,
  printFinishes: true,
  studio3D: true,
  cadDielineLab: true,
  factoryTour: true,
  roiCalculator: true,
  personaSection: true,
  technicalArchive: true,
  complianceMatrix: true,
  blogInsights: true,
  faqSection: true,
};

export interface Mockup3DSpec {
  boxType: string;
  finish: string;
  baseColor: string;
  artworkPreset: string;
  artworkScale: number;
  offsetX?: number;
  offsetY?: number;
}

export interface CreateInquiryPayload {
  source?: string;
  persona: PersonaType;
  structureId: StructureId;
  sku: string;
  productName: string;
  dimensionsLabel: string;
  dimensionsJson: {
    widthOrDia: number;
    depth: number;
    height: number;
  };
  boardStock: string;
  barrierType: string;
  quantity: number;
  estimatedUnitPrice: number;
  toolingFee: number;
  tierLabel: string;
  includeDielineBundle: boolean;
  includeSampleKit: boolean;
  ndaExecuted: boolean;
  roiSnapshot: RoiSnapshot | null;
  contactName: string;
  companyName: string;
  email: string;
  phone: string;
  shippingCity: string;
  notes: string;
  artworkImageUrl?: string;
  artworkFileName?: string;
  mockupSnapshotUrl?: string;
  mockup3dSpec?: Mockup3DSpec | null;
}

export interface InquiryFollowUpEntry {
  by: string;
  role: string;
  action: string;
  at: string;
}

export interface InquiryRecord extends CreateInquiryPayload {
  id: string;
  inquiryCode: string;
  status: InquiryStatus;
  adminNotes: string;
  lastUpdatedBy?: string;
  followUpLog?: InquiryFollowUpEntry[];
  emailStatus: 'sent' | 'simulated_local' | 'failed';
  emailProviderId: string | null;
  emailError: string | null;
  emailPreviewHtml: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  category: string;
  tags: string[];
  author: string;
  readTimeMinutes: number;
  seoTitle: string;
  seoDescription: string;
  status: 'draft' | 'published';
  publishedAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VideoOptimizedVariants {
  webHdMp4?: string;
  webHdMp4Bytes?: number;
  webHdWebm?: string;
  webHdWebmBytes?: number;
  previewMp4?: string;
  previewMp4Bytes?: number;
  posterWebp?: string;
  posterWebpBytes?: number;
}

export interface VideoOptimizationMeta {
  status: 'queued' | 'processing' | 'ready' | 'failed' | 'skipped_no_ffmpeg';
  originalUrl: string;
  originalSizeBytes?: number;
  queuedAt?: string;
  startedAt?: string;
  completedAt?: string;
  error?: string | null;
  variants?: VideoOptimizedVariants;
}

export interface VideoPipelineStatus {
  ffmpeg: {
    available: boolean;
    version: string;
    reason?: string;
  };
  queueLength: number;
  activeJob: {
    filename: string;
    originalUrl: string;
    startedAt: string;
  } | null;
}

export interface MediaAsset {
  name: string;
  url: string;
  source: 'factory-static' | 'uploaded' | 'supabase-storage';
  kind: 'image' | 'video' | 'document';
  sizeBytes: number;
  updatedAt: string;
  videoOptimization?: VideoOptimizationMeta;
}

export interface HeroSettings {
  eyebrow: string;
  headline: string;
  subheadline: string;
  videoUrl: string;
  videoOptimized?: VideoOptimizedVariants;
  posterUrl: string;
  overlayOpacity?: number;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  factoryBadgeLabel: string;
}

export interface ContactSettings {
  companyName: string;
  email: string;
  whatsappNumber: string;
  defaultMoq: string;
  defaultLeadTimeDays: string;
  factoryLocation: string;
}

export interface BrandingSettings {
  logoUrl: string;
  logoLightUrl: string;
  faviconUrl: string;
  logoHeightPx: number;
}

export const DEFAULT_BRANDING: BrandingSettings = {
  logoUrl: '',
  logoLightUrl: '',
  faviconUrl: '',
  logoHeightPx: 40,
};

export interface SiteSettings {
  id: string;
  hero: HeroSettings;
  contact: ContactSettings;
  branding?: BrandingSettings;
  factoryTour: FactoryTourItem[];
  faqs: FaqEntry[];
  sectionVisibility?: SectionVisibility;
  updatedAt: string;
}

export type CadSvgRendererKey =
  | 'folding-carton'
  | 'rigid-gift-box'
  | 'display-box'
  | 'tube'
  | 'slide-box'
  | 'pinch-carton';

export type ParametricAlgorithmKey =
  | 'folding_tuck_end'
  | 'rigid_lid_base'
  | 'drawer_slide'
  | 'paper_tube'
  | 'custom_svg';

export interface CadDimensionRange {
  default: number;
  min: number;
  max: number;
}

export interface CadDimensionSpec {
  length: CadDimensionRange; // or Outer Diameter (OD) for paper_tube
  width: CadDimensionRange; // or Inner Bore / Wall Margin for paper_tube
  height: CadDimensionRange;
}

export interface CadDielineTemplate {
  id: string;
  code: string;
  internalNameZh?: string;
  nameEn: string;
  categoryLabel: string;
  stepsSummaryEn: string;
  svgRendererKey: CadSvgRendererKey;
  algorithmKey?: ParametricAlgorithmKey;
  dimensions?: CadDimensionSpec;
  customSvgTemplate?: string;
  previewImageUrl: string;
  dielineFileUrl: string;
  dielineFileName: string;
  isActive: boolean;
  status?: PublishStatus;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export type TrashEntityType = 'media' | 'product' | 'cad_template';

export interface MediaReference {
  scope: 'hero' | 'factory_tour' | 'product' | 'cad_template' | 'blog';
  labelEn: string;
  labelZh: string;
}

export interface TrashItem {
  id: string;
  entityType: TrashEntityType;
  entityId: string;
  titleEn: string;
  titleZh: string;
  subtitle: string;
  previewUrl: string;
  mediaKind?: 'image' | 'video' | 'document';
  mediaSource?: 'factory-static' | 'uploaded' | 'supabase-storage';
  sizeBytes?: number;
  deletedAt: string;
  payload: unknown;
}

export type AdminRole = 'super_admin' | 'sales_rep' | 'content_editor';

export type AdminPermission =
  | 'inquiries'
  | 'products'
  | 'media'
  | 'cad_templates'
  | 'site_settings'
  | 'trash_purge';

export const ALL_ADMIN_PERMISSIONS: AdminPermission[] = [
  'inquiries',
  'products',
  'media',
  'cad_templates',
  'site_settings',
  'trash_purge',
];

export const ROLE_PERMISSION_PRESETS: Record<AdminRole, AdminPermission[]> = {
  super_admin: ['inquiries', 'products', 'media', 'cad_templates', 'site_settings', 'trash_purge'],
  sales_rep: ['inquiries'],
  content_editor: ['products', 'media', 'cad_templates', 'site_settings'],
};

export interface AdminUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: AdminRole;
  permissions: AdminPermission[];
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  target: string;
  at: string;
}

export function hasAdminPermission(
  user: Pick<AdminUser, 'role' | 'permissions'> | null | undefined,
  perm: AdminPermission
): boolean {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(perm);
}

export function hasAnyAdminPermission(
  user: Pick<AdminUser, 'role' | 'permissions'> | null | undefined,
  perms: AdminPermission[]
): boolean {
  return perms.some((p) => hasAdminPermission(user, p));
}

export interface AuthConfigResponse {
  authMode: 'supabase' | 'local';
  storageMode: 'supabase' | 'local';
  emailMode: 'resend' | 'simulated';
  notifyEmail: string;
  aiVisionProvider?: 'gemini' | 'openai' | null;
  defaultLocalEmail?: string;
}

export interface AdminOverview {
  storageMode: 'supabase' | 'local';
  emailMode: 'resend' | 'simulated';
  authMode: 'supabase' | 'local';
  notifyEmail: string;
  counts: {
    totalInquiries: number;
    newInquiries: number;
    sampleKitRequests: number;
    totalProducts: number;
    publishedPosts: number;
    draftPosts: number;
    mediaAssets: number;
    cadTemplates: number;
    faqCount: number;
    factoryStations: number;
    trashCount: number;
  };
}

export type SecretSource = 'admin' | 'env' | 'none';

export interface MaskedSystemSettings {
  geminiApiKeyMasked: string;
  geminiSource: SecretSource;
  hasAdminGeminiKey: boolean;
  hasEnvGeminiKey: boolean;
  geminiVisionModel: string;
  openaiApiKeyMasked: string;
  openaiSource: SecretSource;
  hasAdminOpenaiKey: boolean;
  hasEnvOpenaiKey: boolean;
  openaiVisionModel: string;
  resendApiKeyMasked: string;
  resendSource: SecretSource;
  hasAdminResendKey: boolean;
  hasEnvResendKey: boolean;
  resendFromEmail: string;
  inquiryNotifyEmail: string;
  aiVisionProvider: 'gemini' | 'openai' | null;
  emailMode: 'resend' | 'simulated';
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface ConnectionTestResult {
  ok: boolean;
  provider: 'gemini' | 'openai' | 'resend';
  source: SecretSource | 'input';
  latencyMs: number;
  errorCode?: string;
  messageZh: string;
  messageEn: string;
}
