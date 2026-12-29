import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BlogArticlePage } from './components/BlogArticlePage';
import { BlogSection } from './components/BlogSection';
import { ComplianceMatrix } from './components/ComplianceMatrix';
import { ConversionDrawer } from './components/ConversionDrawer';
import { GeoFaqSection } from './components/GeoFaqSection';
import { Header } from './components/Header';
import { HeroVideoSection } from './components/HeroVideoSection';
import { PersonaSection } from './components/PersonaSection';
import { PrintFinishesSection } from './components/PrintFinishesSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ProductShowcase } from './components/ProductShowcase';
import { RoiCalculator, RoiSnapshot } from './components/RoiCalculator';
import { TechnicalAccordionSection } from './components/TechnicalAccordionSection';
import { VisualFactoryTour } from './components/VisualFactoryTour';
import { BLOG_SEED } from './data/blogSeed';
import { PERSONA_PROFILES, PersonaType } from './data/personas';
import { DEFAULT_CAD_TEMPLATES, DEFAULT_SITE_SETTINGS } from './data/siteSettingsDefaults';
import { StructureId, StructureSpec, STRUCTURES } from './data/structures';
import {
  fetchPublicBlogPosts,
  fetchPublicCadTemplates,
  fetchPublicProducts,
  fetchPublicSiteSettings,
  getActiveAccessToken,
} from './lib/api';
import {
  BlogPost,
  CadDielineTemplate,
  DEFAULT_SECTION_VISIBILITY,
  SectionVisibility,
  SiteSettings,
} from './types/cms';
import {
  applyDocumentFavicon,
  clampLogoHeight,
  resolveDarkSurfaceLogo,
} from './utils/branding';
import { navigateTo, useAppRoute } from './utils/router';

const AdminPortal = lazy(() => import('./components/admin/AdminPortal'));

export function App() {
  const route = useAppRoute();

  const [products, setProducts] = useState<StructureSpec[]>(STRUCTURES);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(BLOG_SEED);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [cadTemplates, setCadTemplates] = useState<CadDielineTemplate[]>(DEFAULT_CAD_TEMPLATES);

  const [persona, setPersona] = useState<PersonaType>('brand');
  const [selectedStructure, setSelectedStructure] = useState<StructureId>('folding-carton');
  const [inspectModalStructure, setInspectModalStructure] = useState<StructureId | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerStep, setDrawerStep] = useState<1 | 2 | 3>(1);
  const [drawerSampleKit, setDrawerSampleKit] = useState<boolean>(false);
  const [inquirySource, setInquirySource] = useState<string>('conversion_drawer');
  const [roiSnapshot, setRoiSnapshot] = useState<RoiSnapshot | null>(null);
  const [isDraftPreview, setIsDraftPreview] = useState<boolean>(false);

  const wantsDraftPreview = route.view !== 'admin' && route.previewDraft;

  const refreshStorefrontCatalog = useCallback(
    async (allowDraftParam = false) => {
      try {
        const token = allowDraftParam ? await getActiveAccessToken() : null;
        const effectivePreview = Boolean(allowDraftParam && token);
        setIsDraftPreview(effectivePreview);

        const [liveProducts, livePosts, liveSettings, liveTemplates] = await Promise.all([
          fetchPublicProducts(effectivePreview),
          fetchPublicBlogPosts(effectivePreview),
          fetchPublicSiteSettings(effectivePreview),
          fetchPublicCadTemplates(effectivePreview),
        ]);
        if (Array.isArray(liveProducts)) {
          setProducts(liveProducts);
        }
        if (Array.isArray(livePosts)) {
          setBlogPosts(livePosts);
        }
        if (liveSettings && liveSettings.hero) {
          setSiteSettings(liveSettings);
        }
        if (Array.isArray(liveTemplates)) {
          setCadTemplates(liveTemplates);
        }
      } catch {
        // Static catalog & blog seed remain active if API is unreachable
      }
    },
    []
  );

  useEffect(() => {
    void refreshStorefrontCatalog(wantsDraftPreview);
  }, [refreshStorefrontCatalog, wantsDraftPreview, route.view]);

  useEffect(() => {
    if (route.view === 'storefront' && route.inspectProduct) {
      setSelectedStructure(route.inspectProduct);
      setInspectModalStructure(route.inspectProduct);
    }
  }, [route]);

  const sectionVisibility: SectionVisibility = {
    ...DEFAULT_SECTION_VISIBILITY,
    ...(siteSettings.sectionVisibility || {}),
  };

  useEffect(() => {
    applyDocumentFavicon(siteSettings.branding?.faviconUrl);
  }, [siteSettings.branding?.faviconUrl]);

  const darkSurfaceLogoUrl = resolveDarkSurfaceLogo(siteSettings.branding);
  const footerLogoHeightPx = Math.max(
    28,
    Math.round(clampLogoHeight(siteSettings.branding?.logoHeightPx) * 0.85)
  );

  const personaProfile = PERSONA_PROFILES[persona];

  const handleOpenDrawer = (
    step: 1 | 2 | 3 = 1,
    includeSampleKit = false,
    source = 'conversion_drawer'
  ) => {
    setDrawerStep(step);
    setDrawerSampleKit(includeSampleKit);
    setInquirySource(source);
    setDrawerOpen(true);
  };

  const handlePersonaChange = (nextPersona: PersonaType) => {
    setPersona(nextPersona);
    setSelectedStructure(PERSONA_PROFILES[nextPersona].recommendedSku);
  };

  const handleAttachRoi = (snapshot: RoiSnapshot) => {
    setRoiSnapshot(snapshot);
    setSelectedStructure(snapshot.structureId);
    handleOpenDrawer(1, false, 'roi_calculator');
  };

  if (route.view === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-obsidian text-xs font-medium text-cad">
            Loading /admin CMS Workspace...
          </div>
        }
      >
        <AdminPortal
          initialSubPath={route.subPath}
          branding={siteSettings.branding}
          companyName={siteSettings.contact.companyName}
          onStorefrontDataChanged={() => refreshStorefrontCatalog(false)}
        />
      </Suspense>
    );
  }

  return (
    <div className="luxury-paper-bg min-h-screen text-[#1C1E21]">
      {route.view === 'blog' ? (
        <BlogArticlePage
          slug={route.slug}
          initialPosts={blogPosts}
          previewDraft={isDraftPreview}
          onOpenCadDesk={(includeSampleKit = false) =>
            handleOpenDrawer(includeSampleKit ? 2 : 1, includeSampleKit, 'blog_article')
          }
        />
      ) : (
        <>
          {isDraftPreview && (
            <div
              data-testid="draft-preview-banner"
              className="border-b border-amber-500/50 bg-amber-400 px-4 py-2 text-xs font-bold text-[#0B0D0E]"
            >
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-6 lg:px-8">
                <span>
                  ADMIN DRAFT PREVIEW MODE: Draft products, CAD dielines, articles, and FAQs are
                  temporarily visible only to your authenticated admin session.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('/admin')}
                    className="rounded-lg bg-[#0B0D0E] px-3 py-1 text-[11px] font-bold text-[#DFBD69]"
                  >
                    Back to /admin
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('/')}
                    className="rounded-lg border border-[#0B0D0E]/30 bg-white/80 px-3 py-1 text-[11px] font-bold text-[#0B0D0E]"
                  >
                    Exit Preview
                  </button>
                </div>
              </div>
            </div>
          )}

          <Header
            persona={persona}
            sectionVisibility={sectionVisibility}
            branding={siteSettings.branding}
            companyName={siteSettings.contact.companyName}
            onPersonaChange={handlePersonaChange}
            onOpenDrawer={(step = 1, sample = false) => handleOpenDrawer(step, sample, 'header')}
          />

          <main>
            <HeroVideoSection
              personaProfile={personaProfile}
              heroSettings={siteSettings.hero}
              contactSettings={siteSettings.contact}
              onOpenDrawer={(step, sample) => handleOpenDrawer(step, sample, 'hero_cta')}
            />

            <ProductShowcase
              products={products}
              selectedStructure={selectedStructure}
              showRetailRigid={sectionVisibility.retailRigid}
              showCrSection={sectionVisibility.crPackaging}
              isDraftPreview={isDraftPreview}
              onInspectProduct={(id) => {
                setSelectedStructure(id);
                setInspectModalStructure(id);
              }}
              onOpenCadForProduct={(id) => {
                setSelectedStructure(id);
                handleOpenDrawer(1, false, 'product_card');
              }}
            />

            <PrintFinishesSection
              cadTemplates={cadTemplates}
              showPrintFinishes={sectionVisibility.printFinishes}
              show3DStudio={sectionVisibility.studio3D}
              showCadDielineLab={sectionVisibility.cadDielineLab}
              initialCadId={route.cadId}
              isDraftPreview={isDraftPreview}
              onLaunchCustomDieline={(recommendedId) => {
                setSelectedStructure(recommendedId);
                handleOpenDrawer(1, false, 'print_finishes_studio');
              }}
            />

            {sectionVisibility.factoryTour && (
              <VisualFactoryTour
                stations={siteSettings.factoryTour}
                onScheduleAudit={() => handleOpenDrawer(2, true, 'factory_tour_audit')}
              />
            )}

            {sectionVisibility.roiCalculator && (
              <RoiCalculator
                key={persona}
                products={products}
                selectedStructure={selectedStructure}
                onSelectStructure={setSelectedStructure}
                defaultVolume={personaProfile.defaultVolume}
                onAttachRoiToQuote={handleAttachRoi}
              />
            )}

            {sectionVisibility.personaSection && (
              <PersonaSection
                persona={persona}
                profile={personaProfile}
                onPersonaChange={handlePersonaChange}
                onSelectRecommended={(id) => {
                  setSelectedStructure(id);
                  setInspectModalStructure(id);
                }}
              />
            )}

            {sectionVisibility.technicalArchive && (
              <TechnicalAccordionSection
                products={products}
                onInspectProduct={(id) => {
                  setSelectedStructure(id);
                  setInspectModalStructure(id);
                }}
              />
            )}

            {sectionVisibility.complianceMatrix && (
              <ComplianceMatrix
                onRequestCompliancePacket={() =>
                  handleOpenDrawer(2, true, 'compliance_matrix')
                }
              />
            )}

            {sectionVisibility.blogInsights && (
              <BlogSection posts={blogPosts} isDraftPreview={isDraftPreview} />
            )}

            {sectionVisibility.faqSection && (
              <GeoFaqSection faqs={siteSettings.faqs} isDraftPreview={isDraftPreview} />
            )}

            {/* Deep Botanical Forest Green Bottom Conversion CTA Card on Fine Cotton Paper */}
            <section
              id="bottom-inquiry"
              className="luxury-paper-bg relative overflow-hidden border-t border-[#D8D1C2] py-16 lg:py-24"
            >
              <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                <div className="relative overflow-hidden rounded-3xl border border-[#C5A059]/45 bg-[#0F241D] p-8 text-center text-white shadow-paper sm:p-12">
                  <div
                    aria-hidden="true"
                    className="product-gold-glow pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[580px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-2xl"
                  />
                  <div className="relative z-10">
                    <span className="text-xs font-semibold uppercase tracking-widest text-[#C5A059]">
                      DIRECT FACTORY ENGINEERING &amp; QUOTATION DESK
                    </span>
                    <h2 className="mt-3 font-heading text-3xl font-bold tracking-[-0.02em] text-white sm:text-4xl">
                      Ready to Tool Your Custom Luxury Boxes or Certified CR Line?
                    </h2>
                    <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#E6E2D8] sm:text-base">
                      Lock in wholesale factory pricing, receive free ±0.12 mm CAD dielines, and
                      request our physical sample kit featuring hot foil, 3D Spot UV, rigid gift
                      boxes, and CPSC-certified locking prototypes.
                    </p>
                    <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => handleOpenDrawer(1, false, 'bottom_inquiry')}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] px-7 py-4 text-sm font-bold text-[#0F241D] shadow-gold transition hover:brightness-105"
                      >
                        <span>Get Custom Quote →</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenDrawer(2, true, 'bottom_sample_kit')}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#C5A059]/60 bg-[#0B1B15] px-7 py-4 text-sm font-bold text-[#DFC27C] transition hover:border-[#DFC27C] hover:text-white"
                      >
                        <span>Request Free Sample Kit</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </main>

          <footer className="border-t border-[#C5A059]/25 bg-[#0F241D] py-10 text-[#E6E2D8]">
            <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
              <div>
                {darkSurfaceLogoUrl ? (
                  <img
                    data-testid="footer-brand-logo"
                    src={darkSurfaceLogoUrl}
                    alt={siteSettings.contact.companyName || 'Marijuana Packaging Master'}
                    style={{ height: `${footerLogoHeightPx}px` }}
                    className="mb-2 w-auto max-w-[240px] object-contain"
                  />
                ) : (
                  <div className="font-heading text-sm font-bold tracking-[-0.02em] text-white">
                    {siteSettings.contact.companyName || 'MARIJUANA PACKAGING MASTER'}
                  </div>
                )}
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {siteSettings.contact.email} · {siteSettings.contact.factoryLocation} · MOQ{' '}
                  {siteSettings.contact.defaultMoq} ({siteSettings.contact.defaultLeadTimeDays})
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-zinc-300">
                {sectionVisibility.retailRigid && (
                  <a href="#retail-rigid" className="hover:text-[#DFBD69]">
                    Retail &amp; Rigid
                  </a>
                )}
                {sectionVisibility.crPackaging && (
                  <a href="#cr-packaging" className="hover:text-[#DFBD69]">
                    CR Packaging
                  </a>
                )}
                {(sectionVisibility.printFinishes ||
                  sectionVisibility.studio3D ||
                  sectionVisibility.cadDielineLab) && (
                  <a href="#print-finishes" className="hover:text-[#DFBD69]">
                    Print &amp; Finishes
                  </a>
                )}
                {sectionVisibility.factoryTour && (
                  <a href="#factory-tour" className="hover:text-[#DFBD69]">
                    Factory Tour
                  </a>
                )}
                {sectionVisibility.blogInsights && (
                  <a href="#insights" className="hover:text-[#DFBD69]">
                    Insights
                  </a>
                )}
                <a
                  href="/llms.txt"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#DFBD69] hover:underline"
                >
                  /llms.txt
                </a>
                <a
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo('/admin');
                  }}
                  className="rounded border border-[#D4AF37]/30 px-2.5 py-1 text-zinc-200 hover:border-[#DFBD69] hover:text-[#DFBD69]"
                >
                  Admin CMS
                </a>
                <button
                  type="button"
                  onClick={() => handleOpenDrawer(1, false, 'footer')}
                  className="rounded-lg bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-3.5 py-1.5 font-bold text-[#0B0D0E] hover:brightness-105"
                >
                  Get Custom Quote
                </button>
              </div>
            </div>
          </footer>

          <ProductDetailModal
            products={products}
            structureId={inspectModalStructure}
            onClose={() => setInspectModalStructure(null)}
            onLaunchCadEstimator={(id) => {
              setSelectedStructure(id);
              handleOpenDrawer(1, false, 'product_modal');
            }}
            onOrderSampleKit={(id) => {
              setSelectedStructure(id);
              handleOpenDrawer(2, true, 'product_modal_sample');
            }}
          />
        </>
      )}

      <ConversionDrawer
        products={products}
        cadTemplates={cadTemplates}
        contactSettings={siteSettings.contact}
        inquirySource={inquirySource}
        isOpen={drawerOpen}
        initialStep={drawerStep}
        initialSampleKit={drawerSampleKit}
        selectedStructure={selectedStructure}
        persona={persona}
        roiSnapshot={roiSnapshot}
        onClose={() => setDrawerOpen(false)}
        onSelectStructure={setSelectedStructure}
      />
    </div>
  );
}

export default App;
