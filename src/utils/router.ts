import { useEffect, useState } from 'react';

export type AppRoute =
  | { view: 'storefront'; previewDraft: boolean; inspectProduct?: string; cadId?: string }
  | { view: 'admin'; subPath: string }
  | { view: 'blog'; slug: string; previewDraft: boolean };

export function parseRoute(pathname: string, search = ''): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');
  const previewDraft = params.get('preview') === 'draft';
  if (clean === '/admin') {
    return { view: 'admin', subPath: '' };
  }
  if (clean.startsWith('/admin/')) {
    return { view: 'admin', subPath: clean.slice('/admin/'.length) };
  }
  if (clean.startsWith('/blog/')) {
    const slug = decodeURIComponent(clean.slice('/blog/'.length));
    if (slug) return { view: 'blog', slug, previewDraft };
  }
  return {
    view: 'storefront',
    previewDraft,
    inspectProduct: params.get('inspectProduct') || undefined,
    cadId: params.get('cad') || undefined,
  };
}

export function navigateTo(path: string): void {
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current === path) return;
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  const hashIdx = path.indexOf('#');
  if (hashIdx >= 0) {
    const targetId = path.slice(hashIdx + 1);
    window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function useAppRoute(): AppRoute {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(window.location.pathname, window.location.search)
  );

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname, window.location.search));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return route;
}
