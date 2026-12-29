import { vi } from 'vitest';

export const baseUrl = 'https://gateway.test/api/v1';

// Exercise the real API client while keeping all requests inside the test.
export function mockGateway() {
  vi.stubEnv('NEXT_PUBLIC_API_URL', baseUrl);
  vi.stubEnv('NEXT_PUBLIC_APP_KEY', 'test-client');
  document.cookie = 'XSRF-TOKEN=test-xsrf; path=/';
  const requests = vi.fn<typeof fetch>().mockRejectedValue(new Error('Unexpected request'));
  vi.stubGlobal('fetch', requests);
  return requests;
}
