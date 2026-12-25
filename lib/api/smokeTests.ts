import { apiFetch, apiFetchRaw } from './client';

export const statuses = [
  'pending',
  'in_progress',
  'passed',
  'failed',
  'blocked',
  'retest',
  'skipped',
] as const;
export type Status = (typeof statuses)[number];
export type Overview = {
  staff: { id: number; name: string }[];
  modules: string[];
  environments: string[];
  abilities: string[];
  user_id: number;
  cases: number;
  suites: number;
  runs: number;
  open: number;
};
type Scenario = {
  prerequisites: string;
  steps: string[];
  expected_result: string;
  cleanup: string;
  environments: string[];
};
type Identity = {
  id: number;
  code: string;
  module: string;
  priority: 'P0' | 'P1';
  title: string;
  version: number;
};
export type SmokeCase = Identity & Scenario;
export type Suite = { id: number; name: string; case_ids: number[]; version: number };
type Evidence = { id: number; user_id: number; created_at: string };
export type Attempt = {
  id: number;
  attempt: number;
  status: Status;
  actual_result: string | null;
  reason: string | null;
  bug_reference: string | null;
  trace_id: string | null;
  assignee_id: number | null;
  recorded_by: number | null;
  updated_at: string;
  comments: (Evidence & { body: string })[];
  attachments: Evidence[];
};
export type Item = Identity & { case_id: number; snapshot: Scenario; attempts: Attempt[] };
export type Run = {
  id: number;
  version: number;
  branch: string;
  commit_sha: string;
  environment: string;
  tester_id: number;
  creator_id: number;
  started_at: string;
  finalized_at: string | null;
  finalized_by: number | null;
  duration_seconds: number;
  parent_id: number | null;
  suite_name: string | null;
  summary: {
    counts: Record<Status, number>;
    total: number;
    attempts: number;
    blocking: string[];
    review: string[];
    unfinished: string[];
    readiness: string;
    complete: boolean;
    passed_percent: number | null;
    failed_percent: number | null;
  };
};
export type Detail = Run & { items: Item[] };
export type Page<T> = { data: T[]; meta: { page: number; last_page: number; total: number } };
const root = '/super-admin/smoke-tests/';
export const read = <T>(path: string, signal?: AbortSignal): Promise<T> =>
  apiFetch(root + path, { signal, cache: 'no-store' });
export async function save<T = unknown>(path: string, body: FormData | object, method = 'POST'): Promise<T> {
  const response = await apiFetch(root + path, {
    method,
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
  return response.data;
}
export async function download(path: string, name: string) {
  const response = await apiFetchRaw(root + path, { cache: 'no-store' });
  if (!response.ok) throw new Error('Download unavailable. Check your permissions and try again.');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await response.blob());
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export function message(error: unknown): string {
  const err = error as { message?: string; payload?: { errors?: Record<string, string[]> }; status?: number };
  const fields = Object.values(err.payload?.errors ?? {})
    .flat()
    .join(' ');
  return (
    fields ||
    (err.status === 409 ? 'Refresh to check for a newer version. ' : '') +
      (err.message || 'Unable to load smoke tests.')
  );
}
