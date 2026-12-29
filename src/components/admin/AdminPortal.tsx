import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Database,
  ExternalLink,
  FolderOpen,
  Inbox,
  KeyRound,
  LayoutTemplate,
  LogOut,
  Mail,
  Package,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { DEFAULT_CAD_TEMPLATES, DEFAULT_SITE_SETTINGS } from '../../data/siteSettingsDefaults';
import { StructureSpec } from '../../data/structures';
import {
  fetchAdminAuditLogs,
  fetchAdminBlogPosts,
  fetchAdminCadTemplates,
  fetchAdminInquiries,
  fetchAdminMedia,
  fetchAdminOverview,
  fetchAdminProducts,
  fetchAdminSiteSettings,
  fetchAdminSystemSettings,
  fetchAdminTrash,
  fetchAdminUsers,
  logoutAdmin,
  verifyAdminSession,
} from '../../lib/api';
import { AdminI18nProvider, AdminLangToggle, useAdminI18n } from '../../locales/adminI18n';
import {
  AdminOverview,
  AdminRole,
  AdminUser,
  AuditLogEntry,
  BlogPost,
  BrandingSettings,
  CadDielineTemplate,
  InquiryRecord,
  MaskedSystemSettings,
  MediaAsset,
  SiteSettings,
  TrashItem,
  hasAnyAdminPermission,
  hasAdminPermission,
} from '../../types/cms';
import { resolveDarkSurfaceLogo } from '../../utils/branding';
import { navigateTo } from '../../utils/router';
import { AdminBlogTab } from './AdminBlogTab';
import { AdminCadTemplatesTab } from './AdminCadTemplatesTab';
import { AdminInquiriesTab } from './AdminInquiriesTab';
import { AdminLogin } from './AdminLogin';
import { AdminMediaTab } from './AdminMediaTab';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminSiteSettingsTab } from './AdminSiteSettingsTab';
import { AdminSystemSettingsTab } from './AdminSystemSettingsTab';
import { AdminTrashTab } from './AdminTrashTab';
import { AdminUsersTab } from './AdminUsersTab';

interface AdminPortalProps {
  initialSubPath?: string;
  branding?: BrandingSettings;
  companyName?: string;
  onStorefrontDataChanged: () => Promise<void>;
}

type AdminTabId =
  | 'inquiries'
  | 'products'
  | 'site-settings'
  | 'cad-templates'
  | 'blog'
  | 'media'
  | 'users'
  | 'system-settings'
  | 'trash';

const AdminPortalInner: React.FC<AdminPortalProps> = ({
  initialSubPath = '',
  branding,
  companyName,
  onStorefrontDataChanged,
}) => {
  const { t } = useAdminI18n();
  const [checkingAuth, setCheckingAuth] = useState<boolean>(true);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTabId>(() => {
    if (initialSubPath === 'trash') return 'trash';
    if (initialSubPath === 'users') return 'users';
    if (initialSubPath === 'system-settings' || initialSubPath === 'settings') {
      return 'system-settings';
    }
    if (initialSubPath === 'dielines') return 'cad-templates';
    return 'inquiries';
  });
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [products, setProducts] = useState<StructureSpec[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [systemSettings, setSystemSettings] = useState<MaskedSystemSettings | null>(null);
  const [cadTemplates, setCadTemplates] = useState<CadDielineTemplate[]>(DEFAULT_CAD_TEMPLATES);
  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);
  const [staffUsers, setStaffUsers] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);

  const canSeeTrash = useMemo(
    () =>
      hasAnyAdminPermission(adminUser, ['trash_purge', 'media', 'products', 'cad_templates']),
    [adminUser]
  );
  const canPurgeTrash = useMemo(
    () => hasAdminPermission(adminUser, 'trash_purge'),
    [adminUser]
  );
  const isSuperAdmin = adminUser?.role === 'super_admin';

  const permittedPrimaryTabIds = useMemo<AdminTabId[]>(() => {
    if (!adminUser) return [];
    const list: AdminTabId[] = [];
    if (hasAdminPermission(adminUser, 'inquiries')) list.push('inquiries');
    if (hasAdminPermission(adminUser, 'products')) list.push('products');
    if (hasAdminPermission(adminUser, 'site_settings')) list.push('site-settings');
    if (hasAdminPermission(adminUser, 'cad_templates')) list.push('cad-templates');
    if (hasAdminPermission(adminUser, 'site_settings')) list.push('blog');
    if (hasAdminPermission(adminUser, 'media')) list.push('media');
    return list;
  }, [adminUser]);

  const isTabAllowed = useCallback(
    (tab: AdminTabId): boolean => {
      if (!adminUser) return false;
      if (tab === 'users' || tab === 'system-settings') {
        return adminUser.role === 'super_admin';
      }
      if (tab === 'trash') return canSeeTrash;
      return permittedPrimaryTabIds.includes(tab);
    },
    [adminUser, canSeeTrash, permittedPrimaryTabIds]
  );

  // Sync direct URL routes (/admin/users, /admin/system-settings, /admin/trash) cleanly with permissions
  useEffect(() => {
    if (!adminUser) return;
    if (initialSubPath === 'users' && adminUser.role === 'super_admin') {
      setActiveTab('users');
      return;
    }
    if (
      (initialSubPath === 'system-settings' || initialSubPath === 'settings') &&
      adminUser.role === 'super_admin'
    ) {
      setActiveTab('system-settings');
      return;
    }
    if (initialSubPath === 'trash' && canSeeTrash) {
      setActiveTab('trash');
      return;
    }
    if (initialSubPath === 'dielines' && hasAdminPermission(adminUser, 'cad_templates')) {
      setActiveTab('cad-templates');
      return;
    }
    if (!isTabAllowed(activeTab)) {
      const firstAllowed = permittedPrimaryTabIds[0] || (canSeeTrash ? 'trash' : 'inquiries');
      setActiveTab(firstAllowed);
      if (window.location.pathname !== '/admin') {
        navigateTo('/admin');
      }
    }
  }, [adminUser, initialSubPath, canSeeTrash, isTabAllowed, activeTab, permittedPrimaryTabIds]);

  const handleSelectTab = (nextTab: AdminTabId) => {
    if (!isTabAllowed(nextTab)) return;
    setActiveTab(nextTab);
    if (nextTab === 'trash') {
      navigateTo('/admin/trash');
    } else if (nextTab === 'users') {
      navigateTo('/admin/users');
    } else if (nextTab === 'system-settings') {
      navigateTo('/admin/system-settings');
    } else if (nextTab === 'cad-templates') {
      navigateTo('/admin/dielines');
    } else if (
      window.location.pathname === '/admin/trash' ||
      window.location.pathname === '/admin/users' ||
      window.location.pathname === '/admin/system-settings' ||
      window.location.pathname === '/admin/settings' ||
      window.location.pathname === '/admin/dielines'
    ) {
      navigateTo('/admin');
    }
  };

  const loadDashboardData = useCallback(async (user: AdminUser) => {
    setLoadingData(true);
    try {
      const canInq = hasAdminPermission(user, 'inquiries');
      const canProd = hasAdminPermission(user, 'products');
      const canSite = hasAdminPermission(user, 'site_settings');
      const canCad = hasAnyAdminPermission(user, ['cad_templates', 'products']);
      const canMedia = hasAnyAdminPermission(user, [
        'media',
        'products',
        'site_settings',
        'cad_templates',
      ]);
      const canTrash = hasAnyAdminPermission(user, [
        'trash_purge',
        'media',
        'products',
        'cad_templates',
      ]);
      const canUsers = user.role === 'super_admin';

      const [ov, inq, prod, bl, med, site, cads, trash, usersRes, logsRes, sysSettingsRes] =
        await Promise.all([
          fetchAdminOverview().catch(() => null),
          canInq ? fetchAdminInquiries().catch(() => []) : Promise.resolve([]),
          canProd ? fetchAdminProducts().catch(() => []) : Promise.resolve([]),
          canSite ? fetchAdminBlogPosts().catch(() => []) : Promise.resolve([]),
          canMedia ? fetchAdminMedia().catch(() => []) : Promise.resolve([]),
          canSite
            ? fetchAdminSiteSettings().catch(() => DEFAULT_SITE_SETTINGS)
            : Promise.resolve(DEFAULT_SITE_SETTINGS),
          canCad ? fetchAdminCadTemplates().catch(() => []) : Promise.resolve([]),
          canTrash ? fetchAdminTrash().catch(() => []) : Promise.resolve([]),
          canUsers ? fetchAdminUsers().catch(() => []) : Promise.resolve([]),
          canUsers ? fetchAdminAuditLogs().catch(() => []) : Promise.resolve([]),
          canUsers ? fetchAdminSystemSettings().catch(() => null) : Promise.resolve(null),
        ]);

      if (ov) setOverview(ov);
      setInquiries(inq);
      setProducts(prod);
      setPosts(bl);
      setMedia(med);
      setSiteSettings(site);
      setCadTemplates(cads);
      setTrashItems(trash);
      setStaffUsers(usersRes);
      setAuditLogs(logsRes);
      setSystemSettings(sysSettingsRes);
    } finally {
      setLoadingData(false);
    }
  }, []);

  const checkSessionAndLoad = useCallback(async () => {
    setCheckingAuth(true);
    const session = await verifyAdminSession();
    if (session?.user) {
      setAdminUser(session.user);
      await loadDashboardData(session.user);
    } else {
      setAdminUser(null);
    }
    setCheckingAuth(false);
  }, [loadDashboardData]);

  useEffect(() => {
    void checkSessionAndLoad();
  }, [checkSessionAndLoad]);

  const handleRefreshAll = async () => {
    if (adminUser) {
      await loadDashboardData(adminUser);
    }
    await onStorefrontDataChanged();
  };

  const handleSignOut = async () => {
    await logoutAdmin();
    setAdminUser(null);
    navigateTo('/admin');
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D0E] text-xs font-medium text-[#DFBD69]">
        {t.shell.verifyingSession}
      </div>
    );
  }

  if (!adminUser) {
    return (
      <AdminLogin
        branding={siteSettings.branding || branding}
        companyName={siteSettings.contact.companyName || companyName}
        onSuccess={() => void checkSessionAndLoad()}
      />
    );
  }

  const sidebarLogoUrl = resolveDarkSurfaceLogo(siteSettings.branding || branding);

  const roleLabels: Record<AdminRole, string> = {
    super_admin: t.shell.roleSuperAdmin,
    sales_rep: t.shell.roleSalesRep,
    content_editor: t.shell.roleContentEditor,
  };

  const primaryTabs = [
    {
      id: 'inquiries' as const,
      label: t.shell.tabInquiries,
      count: inquiries.length,
      icon: Inbox,
      visible: hasAdminPermission(adminUser, 'inquiries'),
    },
    {
      id: 'products' as const,
      label: t.shell.tabProducts,
      count: products.length,
      icon: Package,
      visible: hasAdminPermission(adminUser, 'products'),
    },
    {
      id: 'site-settings' as const,
      label: t.shell.tabSiteSettings,
      icon: LayoutTemplate,
      visible: hasAdminPermission(adminUser, 'site_settings'),
    },
    {
      id: 'cad-templates' as const,
      label: t.shell.tabCadTemplates,
      count: cadTemplates.length,
      icon: Ruler,
      visible: hasAdminPermission(adminUser, 'cad_templates'),
    },
    {
      id: 'blog' as const,
      label: t.shell.tabBlog,
      count: posts.length,
      icon: BookOpen,
      visible: hasAdminPermission(adminUser, 'site_settings'),
    },
    {
      id: 'media' as const,
      label: t.shell.tabMedia,
      count: media.length,
      icon: FolderOpen,
      visible: hasAdminPermission(adminUser, 'media'),
    },
  ].filter((tab) => tab.visible);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#0B0D0E] lg:flex-row">
      {/* Left Persistent Dark Luxury Sidebar (Desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#D4AF37]/20 bg-[#0B0D0E] text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex flex-col overflow-y-auto p-4">
          {/* Operator Identity & Role Badge */}
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            {sidebarLogoUrl ? (
              <img
                src={sidebarLogoUrl}
                alt={companyName || 'Brand Logo'}
                className="h-9 w-auto max-w-[110px] shrink-0 object-contain"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/35 bg-[#16191D] text-[#DFBD69]">
                <Compass className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate font-heading text-xs font-bold text-white">
                {adminUser.name || adminUser.email}
              </div>
              <div className="mt-0.5 inline-flex items-center gap-1 rounded bg-[#16191D] px-1.5 py-0.5 text-[10px] font-bold text-[#DFBD69]">
                <ShieldCheck className="h-2.5 w-2.5" />
                {roleLabels[adminUser.role]}
              </div>
            </div>
          </div>

          {/* Permitted Module Group */}
          <div className="mt-5">
            <div className="px-2.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              {t.shell.sidebarSectionMain}
            </div>
            <nav className="mt-2 space-y-1">
              {primaryTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`sidebar-tab-${tab.id}`}
                    onClick={() => handleSelectTab(tab.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? 'border border-[#D4AF37]/40 bg-[#16191D] text-[#DFBD69] shadow-sm'
                        : 'border border-transparent text-zinc-300 hover:bg-[#16191D]/60 hover:text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </span>
                    {tab.count !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          active
                            ? 'bg-[#DFBD69] text-[#0B0D0E]'
                            : 'bg-white/10 text-zinc-300'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom System Group: Users (Super Admin ONLY) & Trash */}
        {(isSuperAdmin || canSeeTrash) && (
          <div className="space-y-2 border-t border-white/10 p-4">
            <div className="px-2.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              {t.shell.sidebarSectionSystem}
            </div>

            {isSuperAdmin && (
              <button
                type="button"
                data-testid="sidebar-tab-users"
                onClick={() => handleSelectTab('users')}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  activeTab === 'users'
                    ? 'border border-[#D4AF37]/45 bg-[#16191D] text-[#DFBD69]'
                    : 'border border-white/10 bg-[#16191D]/60 text-zinc-200 hover:border-[#D4AF37]/40 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-[#DFBD69]" />
                  <span>{t.shell.tabUsers}</span>
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold tabular-nums text-zinc-200">
                  {staffUsers.length}
                </span>
              </button>
            )}

            {isSuperAdmin && (
              <button
                type="button"
                data-testid="sidebar-tab-system-settings"
                onClick={() => handleSelectTab('system-settings')}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  activeTab === 'system-settings'
                    ? 'border border-[#D4AF37]/45 bg-[#16191D] text-[#DFBD69]'
                    : 'border border-white/10 bg-[#16191D]/60 text-zinc-200 hover:border-[#D4AF37]/40 hover:text-white'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <KeyRound className="h-4 w-4 shrink-0 text-[#DFBD69]" />
                  <span className="truncate">{t.shell.tabSystemSettings}</span>
                </span>
              </button>
            )}

            {canSeeTrash && (
              <button
                type="button"
                data-testid="sidebar-tab-trash"
                onClick={() => handleSelectTab('trash')}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  activeTab === 'trash'
                    ? 'border border-rose-400/45 bg-rose-950/50 text-rose-200'
                    : 'border border-white/10 bg-[#16191D]/70 text-zinc-300 hover:border-rose-400/40 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Trash2
                    className={`h-4 w-4 ${
                      trashItems.length > 0 ? 'text-rose-400' : 'text-zinc-400'
                    }`}
                  />
                  <span>{t.shell.tabTrash}</span>
                </span>
                <span
                  data-testid="sidebar-trash-badge"
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                    trashItems.length > 0
                      ? 'bg-rose-500 text-white'
                      : 'bg-white/10 text-zinc-400'
                  }`}
                >
                  {trashItems.length}
                </span>
              </button>
            )}
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-40 border-b border-[#D4AF37]/25 bg-[#0B0D0E] text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 lg:hidden">
              {sidebarLogoUrl ? (
                <img
                  src={sidebarLogoUrl}
                  alt={companyName || 'Brand Logo'}
                  className="h-7 w-auto max-w-[140px] object-contain"
                />
              ) : (
                <Compass className="h-5 w-5 text-[#DFBD69]" />
              )}
              <span className="font-heading text-xs font-bold text-white">
                {adminUser.name || adminUser.email}
              </span>
              <span className="rounded bg-[#16191D] px-1.5 py-0.5 text-[10px] font-bold text-[#DFBD69]">
                {roleLabels[adminUser.role]}
              </span>
            </div>

            <div className="hidden flex-wrap items-center gap-2 text-xs lg:flex">
              {overview && (
                <>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#16191D] px-2.5 py-1 text-zinc-200">
                    <Database className="h-3 w-3 text-[#DFBD69]" />
                    {t.shell.storageBadge}:{' '}
                    {overview.storageMode === 'supabase'
                      ? t.shell.storageSupabase
                      : t.shell.storageLocal}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#16191D] px-2.5 py-1 text-zinc-200">
                    <Mail className="h-3 w-3 text-emerald-400" />
                    {t.shell.emailBadge}:{' '}
                    {overview.emailMode === 'resend' ? t.shell.emailResend : t.shell.emailSimulated}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => void handleRefreshAll()}
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1.5 text-zinc-200 hover:border-[#DFBD69] hover:text-[#DFBD69]"
              >
                <RefreshCw className={`h-3 w-3 ${loadingData ? 'animate-spin' : ''}`} />
                <span>{t.shell.sync}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('/')}
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-3 py-1.5 font-bold text-[#0B0D0E] hover:brightness-105"
              >
                <span>{t.shell.openStorefront}</span>
                <ExternalLink className="h-3 w-3" />
              </button>

              <button
                type="button"
                data-testid="admin-sign-out-btn"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1.5 text-zinc-300 hover:bg-[#16191D] hover:text-white"
              >
                <LogOut className="h-3 w-3" />
                <span>{t.shell.signOut}</span>
              </button>

              {/* Top-Right 中 / EN Language Toggle */}
              <AdminLangToggle />
            </div>
          </div>

          {/* Mobile Horizontal Tabs (Filtered by Permissions) */}
          <div className="flex gap-1 overflow-x-auto border-t border-white/10 px-4 lg:hidden">
            {[
              ...primaryTabs,
              ...(isSuperAdmin
                ? [
                    {
                      id: 'users' as const,
                      label: t.shell.tabUsers,
                      count: staffUsers.length,
                      icon: Users,
                    },
                    {
                      id: 'system-settings' as const,
                      label: t.shell.tabSystemSettings,
                      icon: KeyRound,
                    },
                  ]
                : []),
              ...(canSeeTrash
                ? [
                    {
                      id: 'trash' as const,
                      label: t.shell.tabTrash,
                      count: trashItems.length,
                      icon: Trash2,
                    },
                  ]
                : []),
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold tabular-nums transition ${
                    active
                      ? 'border-[#DFBD69] bg-[#16191D] text-[#DFBD69]'
                      : 'border-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>
                    {tab.label}
                    {tab.count !== undefined ? ` (${tab.count})` : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {activeTab === 'inquiries' && hasAdminPermission(adminUser, 'inquiries') && (
            <AdminInquiriesTab inquiries={inquiries} onRefresh={handleRefreshAll} />
          )}
          {activeTab === 'products' && hasAdminPermission(adminUser, 'products') && (
            <AdminProductsTab
              products={products}
              mediaAssets={media}
              cadTemplates={cadTemplates}
              onRefresh={handleRefreshAll}
            />
          )}
          {activeTab === 'site-settings' && hasAdminPermission(adminUser, 'site_settings') && (
            <AdminSiteSettingsTab
              settings={siteSettings}
              mediaAssets={media}
              onRefresh={handleRefreshAll}
            />
          )}
          {activeTab === 'cad-templates' && hasAdminPermission(adminUser, 'cad_templates') && (
            <AdminCadTemplatesTab
              templates={cadTemplates}
              mediaAssets={media}
              onRefresh={handleRefreshAll}
            />
          )}
          {activeTab === 'blog' && hasAdminPermission(adminUser, 'site_settings') && (
            <AdminBlogTab posts={posts} mediaAssets={media} onRefresh={handleRefreshAll} />
          )}
          {activeTab === 'media' && hasAdminPermission(adminUser, 'media') && (
            <AdminMediaTab
              assets={media}
              onRefresh={handleRefreshAll}
              onOpenTrash={canSeeTrash ? () => handleSelectTab('trash') : undefined}
            />
          )}
          {activeTab === 'users' && isSuperAdmin && (
            <AdminUsersTab
              currentUser={adminUser}
              users={staffUsers}
              auditLogs={auditLogs}
              onRefresh={handleRefreshAll}
            />
          )}
          {activeTab === 'system-settings' && isSuperAdmin && (
            <AdminSystemSettingsTab
              settings={systemSettings}
              onRefresh={handleRefreshAll}
            />
          )}
          {activeTab === 'trash' && canSeeTrash && (
            <AdminTrashTab
              items={trashItems}
              canPurge={canPurgeTrash}
              onRefresh={handleRefreshAll}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export const AdminPortal: React.FC<AdminPortalProps> = (props) => (
  <AdminI18nProvider>
    <AdminPortalInner {...props} />
  </AdminI18nProvider>
);

export default AdminPortal;
