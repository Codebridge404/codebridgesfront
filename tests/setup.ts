import '@testing-library/jest-dom/vitest';
import { createElement } from 'react';
import { afterEach, vi } from 'vitest';
import { resetInMemoryAuthTokens } from '@/lib/api/client';

// Keep the router identity stable across re-renders, as in the App Router.
export const router = {
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
};

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => window.location.pathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  localStorage.clear();
  sessionStorage.clear();
  resetInMemoryAuthTokens();
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/';
  window.history.replaceState(null, '', '/');
});

// Mock next/link to render a plain anchor element
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: any) => {
    return createElement('a', { href: typeof href === 'string' ? href : String(href), ...props }, children);
  },
}));
