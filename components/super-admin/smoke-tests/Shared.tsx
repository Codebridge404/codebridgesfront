import { useEffect, useState } from 'react';
import { Badge, Button, Input, Select } from '@/components/ui';
import { message, read, statuses, type Overview, type Page, type Run } from '@/lib/api/smokeTests';

export function useRemote<T>(path: string | null, revision: number): { value?: T; error?: string } {
  const key = path + '|' + revision;
  const [result, setResult] = useState<{ key: string; value?: T; error?: string }>();
  useEffect(() => {
    if (path === null) return;
    const controller = new AbortController();
    read<T>(path, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setResult({ key, value });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ key, error: message(error) });
      });
    return () => controller.abort();
  }, [path, key]);
  return result?.key === key ? result : {};
}

export const label = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
export const staffName = (meta: Overview, id: number | null) =>
  id ? (meta.staff.find((s) => s.id === id)?.name ?? 'Staff #' + id) : 'Unassigned';
export const when = (timestamp: string) => new Date(timestamp).toLocaleString();
export function State({ value }: { value: string }) {
  return (
    <Badge
      variant={
        ['passed', 'ready'].includes(value)
          ? 'success'
          : ['failed', 'blocked'].includes(value)
            ? 'danger'
            : ['review', 'skipped'].includes(value)
              ? 'warning'
              : ['retest', 'in_progress'].includes(value)
                ? 'info'
                : 'neutral'
      }
    >
      {label(value)}
    </Badge>
  );
}
export function Notice({ error }: { error?: string }) {
  return error ? (
    <p role="alert" className="rounded-xl bg-rose-50 text-rose-800 px-4 py-3 text-sm">
      {error}
    </p>
  ) : null;
}
export function Pager({ meta, onChange }: { meta: Page<unknown>['meta']; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 pt-3">
      <span>
        {meta.total} results · Page {meta.page} of {meta.last_page}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={meta.page <= 1} onClick={() => onChange(meta.page - 1)}>
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page >= meta.last_page}
          onClick={() => onChange(meta.page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export type Filters = Record<string, string>;
export function FilterBar({
  meta,
  kind,
  filters,
  apply,
}: {
  meta: Overview;
  kind: 'cases' | 'suites' | 'runs' | 'failed' | 'items';
  filters: Filters;
  apply: (next: Filters) => void;
}) {
  const groups: Record<string, string[]> = {};
  if (kind !== 'suites') {
    groups.module = meta.modules;
    groups.priority = ['P0', 'P1'];
    if (kind !== 'items') groups.environment = meta.environments;
    if (kind !== 'cases' && kind !== 'failed') groups.status = [...statuses];
  }
  return (
    <form
      className="flex flex-wrap gap-2 items-center"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const next: Filters = {};
        data.forEach((v, k) => {
          if (String(v).trim()) next[k] = String(v).trim();
        });
        apply(next);
      }}
    >
      <div className="min-w-44 flex-1">
        <Input
          name="search"
          aria-label="Search"
          defaultValue={filters.search}
          placeholder={
            kind === 'suites'
              ? 'Find a suite'
              : kind === 'runs' || kind === 'failed'
                ? 'Branch, commit, case or run ID'
                : 'Case code or title'
          }
        />
      </div>
      {Object.entries(groups).map(([key, values]) => (
        <div className="max-w-48" key={key}>
          <Select name={key} aria-label={label(key)} defaultValue={filters[key] ?? ''}>
            <option value="">{label(key)}</option>
            {values.map((v) => (
              <option key={v} value={v}>
                {label(v)}
              </option>
            ))}
          </Select>
        </div>
      ))}
      {['runs', 'failed', 'items'].includes(kind) && (
        <div className="max-w-44">
          <Select name="assignee_id" aria-label="Assignee" defaultValue={filters.assignee_id ?? ''}>
            <option value="">Assignee</option>
            {meta.staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
      )}
      <Button type="submit" variant="secondary" size="sm">
        Apply
      </Button>
      <Button variant="ghost" size="sm" type="reset" onClick={() => apply({})}>
        Clear
      </Button>
    </form>
  );
}

export function Metrics({ run, compact = false }: { run: Run; compact?: boolean }) {
  const s = run.summary;
  const seconds = run.duration_seconds;
  const ratio = (count: number, pct: number | null) =>
    count + ' / ' + s.total + ' (' + (pct === null ? 'N/A' : pct + '%') + ')';
  return (
    <div className="space-y-3 text-xs text-slate-600">
      <div className="flex gap-x-4 gap-y-2 flex-wrap items-center tabular-nums">
        <State value={s.readiness} />
        <strong className="text-emerald-700">Passed {ratio(s.counts.passed, s.passed_percent)}</strong>
        <strong className="text-rose-700">Failed {ratio(s.counts.failed, s.failed_percent)}</strong>
        <span>
          {s.total} selected · {s.attempts} attempts
        </span>
        <span>
          {Math.floor(seconds / 3600)}h {Math.floor(seconds / 60) % 60}m {seconds % 60}s
        </span>
      </div>
      {!compact && (
        <>
          <div className="flex overflow-hidden rounded-full h-2 bg-slate-100" aria-hidden>
            {statuses.map((v, i) => (
              <div
                key={v}
                style={{ width: (s.counts[v] / (s.total || 1)) * 100 + '%' }}
                className={
                  [
                    'bg-slate-300',
                    'bg-sky-500',
                    'bg-emerald-500',
                    'bg-rose-500',
                    'bg-orange-500',
                    'bg-indigo-500',
                    'bg-amber-400',
                  ][i]
                }
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            {statuses.map((v) => (
              <span key={v}>
                {label(v)} <b>{s.counts[v]}</b>
              </span>
            ))}
          </div>
          {s.blocking.length > 0 && (
            <p className="text-rose-700">P0 cases awaiting a pass · {s.blocking.join(', ')}</p>
          )}
          {s.unfinished.length > 0 && <p>Incomplete · {s.unfinished.length} cases still open</p>}
          {s.review.length > 0 && (
            <p className="text-amber-800">P1 cases for review · {s.review.join(', ')}</p>
          )}
        </>
      )}
    </div>
  );
}
export const area =
  'mt-1.5 block w-full rounded-xl border border-slate-200 bg-white p-3 font-normal text-sm focus:border-brand focus:outline-brand';
export const field = 'block text-xs font-bold text-slate-700';
export type Action = (job: () => Promise<void>) => void;
